import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ERROR_CODES, type UserRole } from '@media-booking/shared';
import type { Request } from 'express';
import { AppConfigService } from '../../config/config.module';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { AuthenticatedUser } from '../decorators/current-user.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AppException } from '../errors/app.exception';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  sid: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly config: AppConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_UNAUTHORIZED,
        'Vui lòng đăng nhập để truy cập tài nguyên này',
      );
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_UNAUTHORIZED,
        'Access token không hợp lệ',
      );
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: this.config.get('JWT_ACCESS_SECRET'),
      });
    } catch (error) {
      const isExpired = error instanceof Error && error.name === 'TokenExpiredError';
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        isExpired ? ERROR_CODES.AUTH_TOKEN_EXPIRED : ERROR_CODES.AUTH_TOKEN_INVALID,
        isExpired ? 'Phiên đăng nhập đã hết hạn' : 'Access token không hợp lệ',
      );
    }

    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null },
      select: { id: true, email: true, fullName: true, role: true, status: true },
    });

    if (!user) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_UNAUTHORIZED,
        'Tài khoản không tồn tại',
      );
    }

    if (user.status !== 'ACTIVE') {
      throw new AppException(
        HttpStatus.FORBIDDEN,
        ERROR_CODES.AUTH_ACCOUNT_SUSPENDED,
        'Tài khoản đã bị tạm khóa',
      );
    }

    const session = await this.prisma.userSession.findFirst({
      where: {
        id: payload.sid,
        userId: user.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });

    if (!session) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_TOKEN_INVALID,
        'Phiên đăng nhập đã bị thu hồi',
      );
    }

    request.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      sessionId: session.id,
    };

    return true;
  }
}
