import { z } from 'zod';
import { isoDateSchema, isoDateTimeSchema, uuidSchema } from './common.schema';

export const calendarAvailabilityQuerySchema = z
  .object({
    from: isoDateSchema,
    to: isoDateSchema,
    serviceId: uuidSchema.optional(),
  })
  .refine((data) => data.to >= data.from, {
    message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu',
    path: ['to'],
  });

export const dayAvailabilityQuerySchema = z.object({
  date: isoDateSchema,
  serviceId: uuidSchema.optional(),
});

export const checkAvailabilitySchema = z
  .object({
    serviceId: uuidSchema,
    serviceStartAt: isoDateTimeSchema,
    serviceEndAt: isoDateTimeSchema,
  })
  .refine(
    (data) => new Date(data.serviceEndAt).getTime() > new Date(data.serviceStartAt).getTime(),
    {
      message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
      path: ['serviceEndAt'],
    },
  );

export type CalendarAvailabilityQuery = z.infer<typeof calendarAvailabilityQuerySchema>;
export type DayAvailabilityQuery = z.infer<typeof dayAvailabilityQuerySchema>;
export type CheckAvailabilityInput = z.infer<typeof checkAvailabilitySchema>;
