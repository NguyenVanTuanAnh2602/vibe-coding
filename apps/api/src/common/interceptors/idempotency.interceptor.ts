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
import { Observable, from, lastValueFrom } from 'rxjs';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { AuthenticatedUser } from '../decorators/current-user.decorator';
import { IDEMPOTENT_KEY } from '../decorators/idempotent.decorator';
import { AppException } from '../errors/app.exception';
import { sha256Hex } from '../utils/hash.util';
import { generateUuidV7 } from '../utils/uuid.util';
import type { RequestWithId } from './request-id.interceptor';

const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
/** Frees the key if the server stops halfway through a request. */
const RESERVATION_TTL_MS = 60 * 1000;
const WAIT_FOR_FIRST_REQUEST_MS = 10 * 1000;
const POLL_INTERVAL_MS = 200;
/** `responseStatus` of a key whose first request has not finished yet. */
const IN_PROGRESS = 0;

interface RequestIdentity {
  key: string;
  scopeKey: string;
  path: string;
}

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

    // Guests are not scoped by IP: a phone that switches from Wi-Fi to 4G must still match its retry.
    // A replay needs the same key AND the same full request body, so nobody else can read it.
    const scopeKey = request.user?.id ? `user:${request.user.id}` : 'guest';
    const requestHash = sha256Hex(JSON.stringify(request.body ?? {}));

    return from(
      this.handleOnce(
        { key: rawKey, scopeKey, path: request.path },
        request.method,
        requestHash,
        response,
        next,
      ),
    );
  }

  private async handleOnce(
    identity: RequestIdentity,
    method: string,
    requestHash: string,
    response: Response,
    next: CallHandler,
  ): Promise<unknown> {
    const deadline = Date.now() + WAIT_FOR_FIRST_REQUEST_MS;
    let reservationId = await this.reserve(identity, method, requestHash);

    while (!reservationId) {
      const existing = await this.prisma.idempotencyKey.findUnique({
        where: { key_scopeKey_path: identity },
      });

      if (existing && existing.expiresAt.getTime() > Date.now()) {
        if (existing.requestHash !== requestHash) {
          throw new AppException(
            HttpStatus.CONFLICT,
            ERROR_CODES.IDEMPOTENCY_KEY_CONFLICT,
            'Idempotency-Key đã được sử dụng với dữ liệu yêu cầu khác',
          );
        }
        if (existing.responseStatus !== IN_PROGRESS) {
          response.status(existing.responseStatus);
          response.setHeader('X-Idempotent-Replay', 'true');
          return existing.responseBody;
        }
        if (Date.now() >= deadline) {
          throw new AppException(
            HttpStatus.CONFLICT,
            ERROR_CODES.IDEMPOTENCY_REQUEST_IN_PROGRESS,
            'Yêu cầu trước đó đang được xử lý. Vui lòng thử lại sau ít giây',
          );
        }
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
      } else if (existing) {
        await this.prisma.idempotencyKey.deleteMany({
          where: { id: existing.id, expiresAt: existing.expiresAt },
        });
      }
      // The first request may have failed and released the key, or its record has expired
      reservationId = await this.reserve(identity, method, requestHash);
    }

    let result: unknown;
    try {
      result = await lastValueFrom(next.handle());
    } catch (error) {
      // Nothing was created, so the same key may be tried again
      await this.prisma.idempotencyKey
        .deleteMany({ where: { id: reservationId } })
        .catch(() => undefined);
      throw error;
    }

    await this.prisma.idempotencyKey
      .updateMany({
        where: { id: reservationId },
        data: {
          responseStatus: response.statusCode,
          responseBody: result as Prisma.InputJsonValue,
          expiresAt: new Date(Date.now() + IDEMPOTENCY_TTL_MS),
        },
      })
      .catch(() => undefined);
    return result;
  }

  /** Claims the key before any work starts; the unique index lets exactly one request win. */
  private async reserve(
    identity: RequestIdentity,
    method: string,
    requestHash: string,
  ): Promise<string | null> {
    const id = generateUuidV7();
    const { count } = await this.prisma.idempotencyKey.createMany({
      data: [
        {
          id,
          ...identity,
          method,
          requestHash,
          responseStatus: IN_PROGRESS,
          responseBody: {},
          expiresAt: new Date(Date.now() + RESERVATION_TTL_MS),
        },
      ],
      skipDuplicates: true,
    });
    return count === 1 ? id : null;
  }
}
