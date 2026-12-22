import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@media-booking/shared';
import type { Request } from 'express';
import { AppConfigService } from '../../config/config.module';
import { AppException } from '../errors/app.exception';

/**
 * Verifies Origin/Referer headers on cookie-based state-changing requests (e.g. /auth/refresh)
 * to mitigate Cross-Site Request Forgery (CSRF).
 */
@Injectable()
export class CsrfOriginGuard implements CanActivate {
  constructor(private readonly config: AppConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const origin = request.headers.origin;
    const referer = request.headers.referer;

    // Non-browser API clients (curl, server-to-server, tests) without Origin/Referer pass through
    if (!origin && !referer) {
      return true;
    }

    const allowedOrigins = this.config.get('CORS_ORIGINS');
    if (origin && allowedOrigins.includes(origin)) {
      return true;
    }

    if (referer) {
      try {
        const refOrigin = new URL(referer).origin;
        if (allowedOrigins.includes(refOrigin)) {
          return true;
        }
      } catch {
        // Malformed referer falls through to rejection
      }
    }

    throw new AppException(
      HttpStatus.FORBIDDEN,
      ERROR_CODES.CSRF_ORIGIN_INVALID,
      'Nguồn yêu cầu không hợp lệ',
    );
  }
}
