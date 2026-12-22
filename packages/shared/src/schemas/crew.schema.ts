import { z } from 'zod';
import { isoDateTimeSchema, timeHHmmSchema, uuidSchema } from './common.schema';

export const createCrewSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,32}$/, 'Mã ekip gồm 2-32 ký tự chữ hoa, số, _ hoặc -'),
  name: z.string().trim().min(2, 'Tên ekip tối thiểu 2 ký tự').max(120),
  description: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const updateCrewSchema = createCrewSchema.partial();

export const operatingHourItemSchema = z
  .object({
    dayOfWeek: z.coerce.number().int().min(0).max(6),
    openTime: timeHHmmSchema,
    closeTime: timeHHmmSchema,
    isOpen: z.boolean(),
  })
  .refine((item) => !item.isOpen || item.closeTime > item.openTime, {
    message: 'Giờ đóng cửa phải lớn hơn giờ mở cửa',
    path: ['closeTime'],
  });

export const updateOperatingHoursSchema = z.object({
  hours: z.array(operatingHourItemSchema).length(7, 'Phải cung cấp đủ cấu hình cho 7 ngày trong tuần'),
});

export const createCalendarBlockSchema = z
  .object({
    crewId: uuidSchema.nullable().optional(),
    startAt: isoDateTimeSchema,
    endAt: isoDateTimeSchema,
    reason: z.string().trim().min(2, 'Vui lòng nhập lý do khóa lịch').max(500),
  })
  .refine((data) => new Date(data.endAt).getTime() > new Date(data.startAt).getTime(), {
    message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
    path: ['endAt'],
  });

export const listCalendarBlocksQuerySchema = z.object({
  from: isoDateTimeSchema.optional(),
  to: isoDateTimeSchema.optional(),
  crewId: uuidSchema.optional(),
});

export type CreateCrewInput = z.infer<typeof createCrewSchema>;
export type UpdateCrewInput = z.infer<typeof updateCrewSchema>;
export type OperatingHourItemInput = z.infer<typeof operatingHourItemSchema>;
export type UpdateOperatingHoursInput = z.infer<typeof updateOperatingHoursSchema>;
export type CreateCalendarBlockInput = z.infer<typeof createCalendarBlockSchema>;
export type ListCalendarBlocksQuery = z.infer<typeof listCalendarBlocksQuerySchema>;
