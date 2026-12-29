import { z } from 'zod';
import { BOOKING_STATUSES, EVENT_TYPES, PAYMENT_STATUSES } from '../constants/domain.constants';
import {
  isoDateSchema,
  isoDateTimeSchema,
  paginationQuerySchema,
  phoneSchema,
  uuidSchema,
} from './common.schema';

export const createGuestBookingSchema = z
  .object({
    serviceId: uuidSchema,
    eventType: z.enum(EVENT_TYPES),
    serviceStartAt: isoDateTimeSchema,
    serviceEndAt: isoDateTimeSchema,
    // Mandatory customer info for CSKH phone verification
    contactName: z
      .string()
      .trim()
      .min(2, 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự)')
      .max(120, 'Họ tên tối đa 120 ký tự'),
    contactPhone: phoneSchema,
    eventLocationAddress: z
      .string()
      .trim()
      .min(10, 'Vui lòng nhập địa chỉ tổ chức cụ thể (tối thiểu 10 ký tự)')
      .max(500, 'Địa chỉ tối đa 500 ký tự'),
    customerNote: z
      .string()
      .trim()
      .min(10, 'Vui lòng mô tả chi tiết yêu cầu (tối thiểu 10 ký tự)')
      .max(2000, 'Mô tả yêu cầu tối đa 2000 ký tự'),
    contactEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email('Email không hợp lệ')
      .max(255)
      .optional()
      .or(z.literal('').transform(() => undefined)),
  })
  .refine(
    (data) => new Date(data.serviceEndAt).getTime() > new Date(data.serviceStartAt).getTime(),
    {
      message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
      path: ['serviceEndAt'],
    },
  );

export const lookupBookingSchema = z.object({
  bookingCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^BK-\d{8}-[A-Z0-9]{4,8}$/, 'Mã đơn không đúng định dạng (VD: BK-20261222-A3F9)'),
  contactPhone: phoneSchema,
});

export const adminListBookingsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(BOOKING_STATUSES).optional(),
  eventType: z.enum(EVENT_TYPES).optional(),
  assignedCrewId: uuidSchema.optional(),
  fromDate: isoDateSchema.optional(),
  toDate: isoDateSchema.optional(),
  search: z.string().trim().max(100).optional(),
});

// `updatedAt` of the booking shown on the staff member's screen, so a stale screen cannot overwrite
// what a colleague has saved since
const expectedUpdatedAt = isoDateTimeSchema.optional();

export const adminUpdateBookingStatusSchema = z.object({
  expectedUpdatedAt,
  status: z.enum(['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED']),
  assignedCrewId: uuidSchema.nullable().optional(),
  reason: z.string().trim().max(500).optional(),
  adminInternalNote: z.string().trim().max(2000).optional(),
  quotedPriceVnd: z.coerce.number().int().min(0).optional(),
});

export const adminUpdateBookingPaymentSchema = z.object({
  expectedUpdatedAt,
  paymentStatus: z.enum(['UNPAID', 'DEPOSIT_PAID', 'PAID']),
  // Status shown on the staff member's screen, so a stale screen cannot overwrite a newer record
  expectedPaymentStatus: z.enum(PAYMENT_STATUSES),
});

export const adminUpdateBookingSchema = z
  .object({
    expectedUpdatedAt,
    assignedCrewId: uuidSchema.nullable().optional(),
    adminInternalNote: z.string().trim().max(2000).nullable().optional(),
    quotedPriceVnd: z.coerce.number().int().min(0).optional(),
    serviceStartAt: isoDateTimeSchema.optional(),
    serviceEndAt: isoDateTimeSchema.optional(),
    eventLocationAddress: z.string().trim().min(10).max(500).optional(),
    customerNote: z.string().trim().min(10).max(2000).optional(),
  })
  .refine(
    (data) => {
      if ((data.serviceStartAt && !data.serviceEndAt) || (!data.serviceStartAt && data.serviceEndAt)) {
        return false;
      }
      if (data.serviceStartAt && data.serviceEndAt) {
        return new Date(data.serviceEndAt).getTime() > new Date(data.serviceStartAt).getTime();
      }
      return true;
    },
    {
      message: 'Khi dời lịch cần cung cấp cả thời gian bắt đầu và kết thúc hợp lệ',
      path: ['serviceEndAt'],
    },
  );

export type CreateGuestBookingInput = z.infer<typeof createGuestBookingSchema>;
export type LookupBookingInput = z.infer<typeof lookupBookingSchema>;
export type AdminListBookingsQuery = z.infer<typeof adminListBookingsQuerySchema>;
export type AdminUpdateBookingStatusInput = z.infer<typeof adminUpdateBookingStatusSchema>;
export type AdminUpdateBookingPaymentInput = z.infer<typeof adminUpdateBookingPaymentSchema>;
export type AdminUpdateBookingInput = z.infer<typeof adminUpdateBookingSchema>;
