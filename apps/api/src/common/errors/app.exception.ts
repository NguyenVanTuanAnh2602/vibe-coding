import { HttpException, type HttpStatus } from '@nestjs/common';
import type { ApiErrorDetail, ErrorCode } from '@media-booking/shared';

export interface AppExceptionPayload {
  code: ErrorCode | string;
  message: string;
  details?: ApiErrorDetail[];
}

export class AppException extends HttpException {
  readonly errorCode: ErrorCode | string;
  readonly details?: ApiErrorDetail[];

  constructor(
    status: HttpStatus,
    code: ErrorCode | string,
    message: string,
    details?: ApiErrorDetail[],
  ) {
    super({ code, message, details }, status);
    this.errorCode = code;
    this.details = details;
  }
}
