import { z } from 'zod';
import { USER_STATUSES } from '../constants/domain.constants';
import { paginationQuerySchema, phoneSchema } from './common.schema';
import { passwordPolicySchema } from './auth.schema';

export const updateMyProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120).optional(),
  phone: phoneSchema.nullable().optional(),
  avatarUrl: z.string().trim().url('URL ảnh đại diện không hợp lệ').max(500).nullable().optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại').max(128),
    newPassword: passwordPolicySchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
    path: ['newPassword'],
  });

export const adminCreateUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ').max(255),
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
  phone: phoneSchema.optional(),
  password: passwordPolicySchema.optional(),
});

export const adminUpdateUserStatusSchema = z.object({
  status: z.enum(USER_STATUSES),
});

export const adminListUsersQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(USER_STATUSES).optional(),
});

export type UpdateMyProfileInput = z.infer<typeof updateMyProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
export type AdminUpdateUserStatusInput = z.infer<typeof adminUpdateUserStatusSchema>;
export type AdminListUsersQuery = z.infer<typeof adminListUsersQuerySchema>;
