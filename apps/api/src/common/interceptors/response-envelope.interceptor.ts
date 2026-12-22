import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ApiSuccessResponse, PaginationMeta } from '@media-booking/shared';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { SKIP_ENVELOPE_KEY } from '../decorators/skip-envelope.decorator';
import type { RequestWithId } from './request-id.interceptor';

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

function isPaginatedResult(value: unknown): value is PaginatedResult<unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    Array.isArray(candidate.items) &&
    typeof candidate.pagination === 'object' &&
    candidate.pagination !== null &&
    'page' in candidate.pagination &&
    'limit' in candidate.pagination &&
    'total' in candidate.pagination
  );
}

@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_ENVELOPE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<RequestWithId>();

    return next.handle().pipe(
      map((payload: unknown): ApiSuccessResponse<unknown> => {
        const metaBase = {
          requestId: request.requestId ?? 'unknown',
          timestamp: new Date().toISOString(),
        };

        if (isPaginatedResult(payload)) {
          return {
            success: true,
            data: payload.items,
            meta: {
              ...metaBase,
              pagination: payload.pagination,
            },
          };
        }

        return {
          success: true,
          data: payload ?? null,
          meta: metaBase,
        };
      }),
    );
  }
}
