import { Injectable } from '@nestjs/common';
import type { Prisma, User, UserStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

export interface PublicUserView {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  role: string;
  status: string;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  phone: true,
  fullName: true,
  avatarUrl: true,
  role: true,
  status: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmailForAuth(email: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: {
        email: { equals: email, mode: 'insensitive' },
        deletedAt: null,
      },
    });
  }

  async findByIdWithPassword(id: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
  }

  async findPublicById(id: string): Promise<PublicUserView | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: PUBLIC_USER_SELECT,
    });
  }

  async existsByEmail(email: string, excludeId?: string): Promise<boolean> {
    const found = await this.prisma.user.findFirst({
      where: {
        email: { equals: email, mode: 'insensitive' },
        deletedAt: null,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    return Boolean(found);
  }

  async existsByPhone(phone: string, excludeId?: string): Promise<boolean> {
    const found = await this.prisma.user.findFirst({
      where: {
        phone,
        deletedAt: null,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    return Boolean(found);
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  }

  async updateProfile(
    userId: string,
    data: { fullName?: string; phone?: string | null; avatarUrl?: string | null },
  ): Promise<PublicUserView> {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: PUBLIC_USER_SELECT,
    });
  }

  async updatePasswordAndRevokeOtherSessions(
    userId: string,
    newPasswordHash: string,
    keepSessionId?: string,
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash: newPasswordHash },
      }),
      this.prisma.userSession.updateMany({
        where: {
          userId,
          revokedAt: null,
          ...(keepSessionId ? { id: { not: keepSessionId } } : {}),
        },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  async listActiveSessions(userId: string) {
    return this.prisma.userSession.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeOwnSession(userId: string, sessionId: string): Promise<boolean> {
    const result = await this.prisma.userSession.updateMany({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    return result.count > 0;
  }

  async listPaginated(params: {
    page: number;
    limit: number;
    search?: string;
    status?: UserStatus;
  }): Promise<{ items: PublicUserView[]; total: number }> {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(params.status ? { status: params.status } : {}),
      ...(params.search
        ? {
            OR: [
              { fullName: { contains: params.search, mode: 'insensitive' } },
              { email: { contains: params.search, mode: 'insensitive' } },
              { phone: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: PUBLIC_USER_SELECT,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, total };
  }

  async createWithOptionalSetupToken(params: {
    id: string;
    email: string;
    fullName: string;
    phone?: string;
    passwordHash: string;
    setupToken?: {
      id: string;
      tokenHash: string;
      expiresAt: Date;
    };
  }): Promise<PublicUserView> {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          id: params.id,
          email: params.email,
          fullName: params.fullName,
          phone: params.phone ?? null,
          passwordHash: params.passwordHash,
          role: 'ADMIN',
          status: 'ACTIVE',
        },
        select: PUBLIC_USER_SELECT,
      });

      if (params.setupToken) {
        await tx.passwordResetToken.create({
          data: {
            id: params.setupToken.id,
            userId: user.id,
            tokenHash: params.setupToken.tokenHash,
            expiresAt: params.setupToken.expiresAt,
          },
        });
      }

      return user;
    });
  }

  async updateStatusAndRevokeIfSuspended(
    userId: string,
    status: UserStatus,
  ): Promise<PublicUserView> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { status },
        select: PUBLIC_USER_SELECT,
      });

      if (status === 'SUSPENDED') {
        await tx.userSession.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return updated;
    });
  }
}
