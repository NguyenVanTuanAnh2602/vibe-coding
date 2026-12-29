import { z } from 'zod';

export const passwordPolicySchema = z
  .string()
  .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
  .max(128, 'Mật khẩu tối đa 128 ký tự')
  .regex(/[A-Z]/, 'Mật khẩu phải chứa ít nhất 1 chữ in hoa')
  .regex(/[a-z]/, 'Mật khẩu phải chứa ít nhất 1 chữ thường')
  .regex(/\d/, 'Mật khẩu phải chứa ít nhất 1 chữ số');

export const loginSchema = z.object({
  // Not required to be an email: local and trial setups sign in as "admin"
  email: z.string().trim().toLowerCase().min(1, 'Email không hợp lệ').max(255),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Mã đặt lại mật khẩu không hợp lệ').max(256),
  newPassword: passwordPolicySchema,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
