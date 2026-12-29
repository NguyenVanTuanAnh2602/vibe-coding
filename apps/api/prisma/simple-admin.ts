import * as argon2 from 'argon2';
import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import { generateUuidV7 } from '../src/common/utils/uuid.util';

// Tài khoản dễ nhớ cho máy cá nhân và bản dùng thử. Mã nguồn công khai nên ai cũng biết mật khẩu này.
const LOGIN = 'admin';
const PASSWORD = '123456';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error(`Chỉ tạo tài khoản ${LOGIN}/${PASSWORD} khi NODE_ENV=development, không dùng cho bản chạy thật.`);
  }

  const account = {
    passwordHash: await argon2.hash(PASSWORD, { type: argon2.argon2id }),
    status: UserStatus.ACTIVE,
  };
  const existing = await prisma.user.findFirst({ where: { email: LOGIN, deletedAt: null } });
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: account });
  } else {
    await prisma.user.create({
      data: {
        ...account,
        id: generateUuidV7(),
        email: LOGIN,
        fullName: 'Quản trị viên',
        role: UserRole.ADMIN,
      },
    });
  }
  console.log(`Đăng nhập bằng: ${LOGIN} / ${PASSWORD}`);
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
