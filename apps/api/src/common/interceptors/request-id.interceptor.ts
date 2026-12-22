import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';
import { generateUuidV7 } from '../utils/uuid.util';

export interface RequestWithId extends Request {
  requestId?: string;
}

@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithId>();
    const response = http.getResponse<Response>();

    const pinoId = typeof request.id === 'string' ? request.id : undefined;
    const incoming = request.header('x-request-id');
    const requestId =
      pinoId ??
      (incoming && /^[a-zA-Z0-9._-]{8,64}$/.test(incoming)
        ? incoming
        : `req_${generateUuidV7().replace(/-/g, '')}`);

    request.requestId = requestId;
    response.setHeader('X-Request-Id', requestId);

    return next.handle();
  }
}
