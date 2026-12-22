import { HttpStatus, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import {
  ERROR_CODES,
  type ForgotPasswordInput,
  type LoginInput,
  type ResetPasswordInput,
} from '@media-booking/shared';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AppException } from '../../common/errors/app.exception';
import type { AccessTokenPayload } from '../../common/guards/jwt-auth.guard';
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from '../../common/utils/hash.util';
import { generateUuidV7 } from '../../common/utils/uuid.util';
import { AppConfigService } from '../../config/config.module';
import { AuditService } from '../audit/audit.service';
import type { PublicUserView } from '../users/users.repository';
import { UsersService } from '../users/users.service';
import { AuthRepository } from './auth.repository';
import { AUTH_EVENTS, type PasswordResetRequestedEvent } from './events/auth.events';

export interface AuthClientMeta {
  userAgent?: string | null;
  ipAddress?: string | null;
  requestId?: string | null;
}

export interface AuthTokenResult {
  user: PublicUserView;
  accessToken: string;
  accessTokenExpiresInSeconds: number;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: AppConfigService,
    private readonly eventEmitter: EventEmitter2,
    private readonly auditService: AuditService,
  ) {}

  async login(input: LoginInput, meta: AuthClientMeta): Promise<AuthTokenResult> {
    const user = await this.usersService.findByEmailForAuth(input.email);
    if (!user) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_INVALID_CREDENTIALS,
        'Email hoặc mật khẩu không chính xác',
      );
    }

    const passwordValid = await verifyPassword(user.passwordHash, input.password);
    if (!passwordValid) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_INVALID_CREDENTIALS,
        'Email hoặc mật khẩu không chính xác',
      );
    }

    if (user.status !== 'ACTIVE') {
      throw new AppException(
        HttpStatus.FORBIDDEN,
        ERROR_CODES.AUTH_ACCOUNT_SUSPENDED,
        'Tài khoản đã bị tạm khóa. Vui lòng liên hệ quản trị viên.',
      );
    }

    const sessionId = generateUuidV7();
    const tokenFamilyId = generateUuidV7();
    const refreshToken = generateOpaqueToken(48);
    const refreshTtlDays = this.config.get('JWT_REFRESH_TTL_DAYS');
    const refreshTokenExpiresAt = new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000);

    await this.authRepository.createSession({
      id: sessionId,
      userId: user.id,
      tokenFamilyId,
      refreshTokenHash: sha256Hex(refreshToken),
      userAgent: meta.userAgent ? meta.userAgent.slice(0, 500) : null,
      ipAddress: meta.ipAddress ?? null,
      expiresAt: refreshTokenExpiresAt,
    });

    await this.usersService.recordLastLogin(user.id);

    const accessTokenExpiresInSeconds = this.config.get('JWT_ACCESS_TTL_SECONDS');
    const accessToken = await this.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      sid: sessionId,
    });

    await this.auditService.record({
      actorId: user.id,
      action: 'AUTH_LOGIN_SUCCESS',
      entityType: 'user_session',
      entityId: sessionId,
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    const publicUser = await this.usersService.findPublicById(user.id);
    if (!publicUser) {
      throw new AppException(HttpStatus.NOT_FOUND, ERROR_CODES.USER_NOT_FOUND, 'Không tìm thấy tài khoản');
    }

    return {
      user: publicUser,
      accessToken,
      accessTokenExpiresInSeconds,
      refreshToken,
      refreshTokenExpiresAt,
    };
  }

  async refresh(rawRefreshToken: string | undefined, meta: AuthClientMeta): Promise<AuthTokenResult> {
    if (!rawRefreshToken) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_TOKEN_INVALID,
        'Thiếu refresh token',
      );
    }

    const tokenHash = sha256Hex(rawRefreshToken);
    const session = await this.authRepository.findSessionByTokenHash(tokenHash);

    if (!session) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_TOKEN_INVALID,
        'Refresh token không hợp lệ',
      );
    }

    // Reuse detection: if a rotated/revoked refresh token is replayed, revoke entire family!
    if (session.revokedAt) {
      await this.authRepository.revokeTokenFamily(session.tokenFamilyId);
      await this.auditService.record({
        actorId: session.userId,
        action: 'AUTH_TOKEN_REUSE_DETECTED',
        entityType: 'user_session',
        entityId: session.id,
        metadata: { tokenFamilyId: session.tokenFamilyId },
        ipAddress: meta.ipAddress,
        requestId: meta.requestId,
      });

      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_TOKEN_REUSE_DETECTED,
        'Phát hiện bất thường phiên đăng nhập. Toàn bộ phiên liên quan đã bị thu hồi.',
      );
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_TOKEN_EXPIRED,
        'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      );
    }

    const user = await this.usersService.findPublicById(session.userId);
    if (!user || user.status !== 'ACTIVE') {
      await this.authRepository.revokeTokenFamily(session.tokenFamilyId);
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTH_UNAUTHORIZED,
        'Tài khoản không khả dụng',
      );
    }

    const newSessionId = generateUuidV7();
    const newRefreshToken = generateOpaqueToken(48);
    const refreshTtlDays = this.config.get('JWT_REFRESH_TTL_DAYS');
    const refreshTokenExpiresAt = new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000);

    await this.authRepository.rotateSession({
      oldSessionId: session.id,
      newSession: {
        id: newSessionId,
        userId: user.id,
        tokenFamilyId: session.tokenFamilyId,
        refreshTokenHash: sha256Hex(newRefreshToken),
        userAgent: meta.userAgent ? meta.userAgent.slice(0, 500) : null,
        ipAddress: meta.ipAddress ?? null,
        expiresAt: refreshTokenExpiresAt,
      },
    });

    const accessTokenExpiresInSeconds = this.config.get('JWT_ACCESS_TTL_SECONDS');
    const accessToken = await this.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role as 'ADMIN',
      sid: newSessionId,
    });

    return {
      user,
      accessToken,
      accessTokenExpiresInSeconds,
      refreshToken: newRefreshToken,
      refreshTokenExpiresAt,
    };
  }

  async logout(actor: AuthenticatedUser): Promise<{ loggedOut: true }> {
    await this.authRepository.revokeSessionById(actor.sessionId, actor.id);
    return { loggedOut: true };
  }

  async logoutAll(actor: AuthenticatedUser): Promise<{ revokedCount: number }> {
    const revokedCount = await this.authRepository.revokeAllUserSessions(actor.id);
    return { revokedCount };
  }

  async forgotPassword(input: ForgotPasswordInput): Promise<{ message: string }> {
    const genericMessage =
      'Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi tới hộp thư của bạn.';

    const user = await this.usersService.findByEmailForAuth(input.email);
    if (!user || user.status !== 'ACTIVE') {
      return { message: genericMessage };
    }

    const rawToken = generateOpaqueToken(32);
    const expiresInMinutes = this.config.get('PASSWORD_RESET_TTL_MINUTES');
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

    await this.authRepository.createPasswordResetToken({
      id: generateUuidV7(),
      userId: user.id,
      tokenHash: sha256Hex(rawToken),
      expiresAt,
    });

    const event: PasswordResetRequestedEvent = {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      rawToken,
      expiresInMinutes,
    };
    this.eventEmitter.emit(AUTH_EVENTS.PASSWORD_RESET_REQUESTED, event);

    return { message: genericMessage };
  }

  async resetPassword(
    input: ResetPasswordInput,
    meta: AuthClientMeta,
  ): Promise<{ reset: true }> {
    const tokenHash = sha256Hex(input.token);
    const record = await this.authRepository.findValidPasswordResetToken(tokenHash);

    if (!record) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ERROR_CODES.AUTH_RESET_TOKEN_INVALID,
        'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn',
      );
    }

    const newPasswordHash = await hashPassword(input.newPassword);
    await this.authRepository.consumePasswordResetAndUpdatePassword({
      resetTokenId: record.id,
      userId: record.userId,
      newPasswordHash,
    });

    await this.auditService.record({
      actorId: record.userId,
      action: 'AUTH_PASSWORD_RESET_COMPLETED',
      entityType: 'user',
      entityId: record.userId,
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return { reset: true };
  }

  private signAccessToken(payload: AccessTokenPayload): Promise<string> {
    return this.jwtService.signAsync(payload, {
      secret: this.config.get('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get('JWT_ACCESS_TTL_SECONDS'),
    });
  }
}
