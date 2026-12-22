import { HttpStatus, Injectable, PipeTransform } from '@nestjs/common';
import { ERROR_CODES } from '@media-booking/shared';
import type { ZodSchema } from 'zod';
import { AppException } from '../errors/app.exception';

@Injectable()
export class ZodValidationPipe<TOutput = unknown> implements PipeTransform<unknown, TOutput> {
  constructor(private readonly schema: ZodSchema<TOutput>) {}

  transform(value: unknown): TOutput {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        message: issue.message,
        code: issue.code,
      }));

      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ERROR_CODES.VALIDATION_ERROR,
        'Dữ liệu đầu vào không hợp lệ',
        details,
      );
    }
    return parsed.data;
  }
}
