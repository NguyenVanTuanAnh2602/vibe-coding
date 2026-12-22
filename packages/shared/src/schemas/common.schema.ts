import { z } from 'zod';
import { PAGINATION_DEFAULTS } from '../constants/domain.constants';

/**
 * Vietnamese mobile & landline phone number format:
 * accepts 0xxxxxxxxx (10-11 digits) or +84xxxxxxxxx
 */
export const VIETNAM_PHONE_REGEX = /^(?:\+84|0)(?:3|5|7|8|9|2)\d{8,9}$/;

export const uuidSchema = z.string().uuid('Giá trị phải là UUID hợp lệ');

export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.-]/g, ''))
  .refine((v) => VIETNAM_PHONE_REGEX.test(v), {
    message: 'Số điện thoại Việt Nam không hợp lệ (VD: 0912345678 hoặc +84912345678)',
  });

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải có định dạng YYYY-MM-DD');

export const timeHHmmSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Giờ phải có định dạng HH:mm (00:00 - 23:59)');

export const isoDateTimeSchema = z
  .string()
  .datetime({ offset: true, message: 'Thời gian phải theo chuẩn ISO-8601 có múi giờ' });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(PAGINATION_DEFAULTS.PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION_DEFAULTS.MAX_LIMIT)
    .default(PAGINATION_DEFAULTS.LIMIT),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
