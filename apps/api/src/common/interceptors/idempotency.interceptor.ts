import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES } from '@media-booking/shared';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';
import { Observable, from, of } from 'rxjs';
import { mergeMap } from 'rxjs/operators';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { AuthenticatedUser } from '../decorators/current-user.decorator';
import { IDEMPOTENT_KEY } from '../decorators/idempotent.decorator';
import { AppException } from '../errors/app.exception';
import { sha256Hex } from '../utils/hash.util';
import { generateUuidV7 } from '../utils/uuid.util';
import type { RequestWithId } from './request-id.interceptor';

const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const isIdempotent = this.reflector.getAllAndOverride<boolean>(IDEMPOTENT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!isIdempotent) {
      return next.handle();
    }

    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithId & { user?: AuthenticatedUser }>();
    const response = http.getResponse<Response>();

    const rawKey = request.header('idempotency-key')?.trim();
    if (!rawKey) {
      // Allow optional absence only if client omitted header? Enforce when provided or require for safe retry:
      // Requiring Idempotency-Key or gracefully falling back if absent? Blueprint mandates header on POST /bookings.
      // Let's validate format when provided, and require non-empty key on @Idempotent endpoints.
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ERROR_CODES.IDEMPOTENCY_KEY_REQUIRED,
        'Thiếu header Idempotency-Key (UUID hoặc chuỗi định danh duy nhất cho yêu cầu)',
      );
    }

    if (rawKey.length < 8 || rawKey.length > 128) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ERROR_CODES.VALIDATION_ERROR,
        'Header Idempotency-Key phải dài từ 8 đến 128 ký tự',
      );
    }

    const scopeKey = request.user?.id
      ? `user:${request.user.id}`
      : `guest:${sha256Hex(request.ip ?? 'unknown').slice(0, 32)}`;
    const path = request.path;
    const requestHash = sha256Hex(JSON.stringify(request.body ?? {}));

    return from(
      this.prisma.idempotencyKey.findUnique({
        where: {
          key_scopeKey_path: {
            key: rawKey,
            scopeKey,
            path,
          },
        },
      }),
    ).pipe(
      mergeMap((existing) => {
        if (existing && existing.expiresAt.getTime() > Date.now()) {
          if (existing.requestHash !== requestHash) {
            throw new AppException(
              HttpStatus.CONFLICT,
              ERROR_CODES.IDEMPOTENCY_KEY_CONFLICT,
              'Idempotency-Key đã được sử dụng với dữ liệu yêu cầu khác',
            );
          }
          response.status(existing.responseStatus);
          response.setHeader('X-Idempotent-Replay', 'true');
          return of(existing.responseBody);
        }

        return next.handle().pipe(
          mergeMap((result: unknown) =>
            from(
              this.prisma.idempotencyKey
                .upsert({
                  where: {
                    key_scopeKey_path: {
                      key: rawKey,
                      scopeKey,
                      path,
                    },
                  },
                  update: {
                    requestHash,
                    responseStatus: response.statusCode,
                    responseBody: result as Prisma.InputJsonValue,
                    expiresAt: new Date(Date.now() + IDEMPOTENCY_TTL_MS),
                  },
                  create: {
                    id: generateUuidV7(),
                    key: rawKey,
                    scopeKey,
                    method: request.method,
                    path,
                    requestHash,
                    responseStatus: response.statusCode,
                    responseBody: result as Prisma.InputJsonValue,
                    expiresAt: new Date(Date.now() + IDEMPOTENCY_TTL_MS),
                  },
                })
                .catch(() => undefined),
            ).pipe(mergeMap(() => of(result))),
          ),
        );
      }),
    );
  }
}
