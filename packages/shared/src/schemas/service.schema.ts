import { z } from 'zod';
import { BOOKING_DEFAULTS, EVENT_TYPES } from '../constants/domain.constants';
import { paginationQuerySchema, uuidSchema } from './common.schema';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const createServiceCategorySchema = z.object({
  name: z.string().trim().min(2, 'Tên danh mục tối thiểu 2 ký tự').max(150),
  slug: z.string().trim().toLowerCase().regex(slugRegex, 'Slug chỉ gồm chữ thường, số và dấu gạch ngang').max(100).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  icon: z.string().trim().max(64).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const updateServiceCategorySchema = createServiceCategorySchema.partial();

export const createServiceSchema = z.object({
  categoryId: uuidSchema,
  name: z.string().trim().min(2, 'Tên dịch vụ tối thiểu 2 ký tự').max(200),
  slug: z.string().trim().toLowerCase().regex(slugRegex, 'Slug không hợp lệ').max(150).optional(),
  shortDescription: z.string().trim().min(5, 'Mô tả ngắn tối thiểu 5 ký tự').max(300),
  description: z.string().trim().min(10, 'Mô tả chi tiết tối thiểu 10 ký tự').max(5000),
  eventTypes: z.array(z.enum(EVENT_TYPES)).min(1, 'Chọn ít nhất 1 loại sự kiện'),
  basePriceVnd: z.coerce.number().int().min(0, 'Giá dịch vụ không âm'),
  depositPercent: z.coerce.number().int().min(0).max(100).default(0),
  defaultDurationMinutes: z.coerce
    .number()
    .int()
    .min(BOOKING_DEFAULTS.MIN_DURATION_MINUTES)
    .max(BOOKING_DEFAULTS.MAX_DURATION_MINUTES)
    .default(120),
  bufferBeforeMinutes: z.coerce
    .number()
    .int()
    .min(0)
    .max(360)
    .default(BOOKING_DEFAULTS.BUFFER_BEFORE_MINUTES),
  bufferAfterMinutes: z.coerce
    .number()
    .int()
    .min(0)
    .max(360)
    .default(BOOKING_DEFAULTS.BUFFER_AFTER_MINUTES),
  thumbnailUrl: z.string().trim().url('URL ảnh không hợp lệ').max(500).nullable().optional(),
  deliverables: z.array(z.string().trim().min(1).max(200)).default([]),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const updateServiceSchema = createServiceSchema.partial();

export const listServicesQuerySchema = paginationQuerySchema.extend({
  categorySlug: z.string().trim().max(100).optional(),
  eventType: z.enum(EVENT_TYPES).optional(),
  search: z.string().trim().max(100).optional(),
  includeInactive: z.coerce.boolean().optional(),
  sortBy: z.enum(['sortOrder', 'basePriceVnd', 'createdAt', 'name']).default('sortOrder'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

export type CreateServiceCategoryInput = z.infer<typeof createServiceCategorySchema>;
export type UpdateServiceCategoryInput = z.infer<typeof updateServiceCategorySchema>;
export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type ListServicesQuery = z.infer<typeof listServicesQuerySchema>;
