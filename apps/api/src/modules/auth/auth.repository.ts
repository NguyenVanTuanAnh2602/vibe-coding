import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createSession(data: {
    id: string;
    userId: string;
    tokenFamilyId: string;
    refreshTokenHash: string;
    userAgent: string | null;
    ipAddress: string | null;
    expiresAt: Date;
  }) {
    return this.prisma.userSession.create({ data });
  }

  async findSessionByTokenHash(refreshTokenHash: string) {
    return this.prisma.userSession.findUnique({
      where: { refreshTokenHash },
    });
  }

  async revokeTokenFamily(tokenFamilyId: string): Promise<number> {
    const res = await this.prisma.userSession.updateMany({
      where: { tokenFamilyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return res.count;
  }

  async rotateSession(params: {
    oldSessionId: string;
    newSession: {
      id: string;
      userId: string;
      tokenFamilyId: string;
      refreshTokenHash: string;
      userAgent: string | null;
      ipAddress: string | null;
      expiresAt: Date;
    };
  }): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.userSession.create({
        data: params.newSession,
      }),
      this.prisma.userSession.update({
        where: { id: params.oldSessionId },
        data: {
          revokedAt: new Date(),
          replacedBySessionId: params.newSession.id,
        },
      }),
    ]);
  }

  async revokeSessionById(sessionId: string, userId: string): Promise<void> {
    await this.prisma.userSession.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllUserSessions(userId: string): Promise<number> {
    const res = await this.prisma.userSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return res.count;
  }

  async createPasswordResetToken(data: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.passwordResetToken.create({ data });
  }

  async findValidPasswordResetToken(tokenHash: string) {
    return this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
  }

  async consumePasswordResetAndUpdatePassword(params: {
    resetTokenId: string;
    userId: string;
    newPasswordHash: string;
  }): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: params.userId },
        data: { passwordHash: params.newPasswordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: params.resetTokenId },
        data: { usedAt: now },
      }),
      this.prisma.userSession.updateMany({
        where: { userId: params.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
  }
}
