import { passwordPolicySchema } from '@media-booking/shared';
import { z } from 'zod';

const seedAdminSchema = z.object({
  SEED_ADMIN_EMAIL: z
    .string({ required_error: 'chưa có giá trị' })
    .trim()
    .toLowerCase()
    .email('chưa điền hoặc không phải địa chỉ email hợp lệ'),
  SEED_ADMIN_PASSWORD: passwordPolicySchema
    .refine((val) => val.length >= 12, 'Mật khẩu quản trị phải có ít nhất 12 ký tự')
    .refine((val) => !/^admin/i.test(val), 'Mật khẩu không được bắt đầu bằng "admin" vì quá dễ đoán'),
  SEED_ADMIN_NAME: z.string().trim().optional(),
  SEED_ADMIN_PHONE: z.string().trim().optional(),
});

export interface SeedAdmin {
  email: string;
  password: string;
  fullName: string;
  phone: string | null;
}

/** Reads the first admin account from the environment. There is deliberately no default password. */
export function readSeedAdmin(env: Record<string, string | undefined>): SeedAdmin {
  const result = seedAdminSchema.safeParse({
    ...env,
    SEED_ADMIN_PASSWORD: env.SEED_ADMIN_PASSWORD ?? '',
  });
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Chưa tạo được tài khoản quản trị. Hãy mở file .env, tự đặt các giá trị sau rồi chạy lại:\n${details}`,
    );
  }
  const data = result.data;
  return {
    email: data.SEED_ADMIN_EMAIL,
    password: data.SEED_ADMIN_PASSWORD,
    fullName: data.SEED_ADMIN_NAME || 'Quản trị viên',
    phone: data.SEED_ADMIN_PHONE || null,
  };
}
