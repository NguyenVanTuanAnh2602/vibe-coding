import { HttpStatus, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  ERROR_CODES,
  type AdminCreateUserInput,
  type AdminListUsersQuery,
  type AdminUpdateUserStatusInput,
  type ChangePasswordInput,
  type UpdateMyProfileInput,
} from '@media-booking/shared';
import type { User } from '@prisma/client';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AppException } from '../../common/errors/app.exception';
import type { PaginatedResult } from '../../common/interceptors/response-envelope.interceptor';
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from '../../common/utils/hash.util';
import { generateUuidV7 } from '../../common/utils/uuid.util';
import { AppConfigService } from '../../config/config.module';
import { AuditService } from '../audit/audit.service';
import { AUTH_EVENTS, type AdminUserInvitedEvent } from '../auth/events/auth.events';
import { type PublicUserView, UsersRepository } from './users.repository';

export interface RequestMeta {
  ipAddress?: string | null;
  requestId?: string | null;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly config: AppConfigService,
    private readonly eventEmitter: EventEmitter2,
    private readonly auditService: AuditService,
  ) {}

  // --- Public cross-module methods consumed by AuthModule ---
  async findByEmailForAuth(email: string): Promise<User | null> {
    return this.usersRepository.findByEmailForAuth(email);
  }

  async findPublicById(id: string): Promise<PublicUserView | null> {
    return this.usersRepository.findPublicById(id);
  }

  async recordLastLogin(userId: string): Promise<void> {
    await this.usersRepository.updateLastLogin(userId);
  }

  // --- Authenticated Profile Operations ---
  async getMyProfile(userId: string): Promise<PublicUserView> {
    const user = await this.usersRepository.findPublicById(userId);
    if (!user) {
      throw new AppException(HttpStatus.NOT_FOUND, ERROR_CODES.USER_NOT_FOUND, 'Không tìm thấy tài khoản');
    }
    return user;
  }

  async updateMyProfile(userId: string, input: UpdateMyProfileInput): Promise<PublicUserView> {
    if (input.phone) {
      const phoneTaken = await this.usersRepository.existsByPhone(input.phone, userId);
      if (phoneTaken) {
        throw new AppException(
          HttpStatus.CONFLICT,
          ERROR_CODES.USER_PHONE_ALREADY_EXISTS,
          'Số điện thoại đã được sử dụng bởi tài khoản khác',
        );
      }
    }

    return this.usersRepository.updateProfile(userId, {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
    });
  }

  async changeMyPassword(
    actor: AuthenticatedUser,
    input: ChangePasswordInput,
    meta: RequestMeta,
  ): Promise<{ changed: true }> {
    const user = await this.usersRepository.findByIdWithPassword(actor.id);
    if (!user) {
      throw new AppException(HttpStatus.NOT_FOUND, ERROR_CODES.USER_NOT_FOUND, 'Không tìm thấy tài khoản');
    }

    const valid = await verifyPassword(user.passwordHash, input.currentPassword);
    if (!valid) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ERROR_CODES.AUTH_PASSWORD_MISMATCH,
        'Mật khẩu hiện tại không chính xác',
      );
    }

    const newHash = await hashPassword(input.newPassword);
    await this.usersRepository.updatePasswordAndRevokeOtherSessions(
      actor.id,
      newHash,
      actor.sessionId,
    );

    await this.auditService.record({
      actorId: actor.id,
      action: 'USER_PASSWORD_CHANGED',
      entityType: 'user',
      entityId: actor.id,
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return { changed: true };
  }

  async listMySessions(actor: AuthenticatedUser) {
    const sessions = await this.usersRepository.listActiveSessions(actor.id);
    return sessions.map((session) => ({
      ...session,
      isCurrent: session.id === actor.sessionId,
    }));
  }

  async revokeMySession(actor: AuthenticatedUser, sessionId: string): Promise<{ revoked: true }> {
    const revoked = await this.usersRepository.revokeOwnSession(actor.id, sessionId);
    if (!revoked) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.SESSION_NOT_FOUND,
        'Không tìm thấy phiên đăng nhập hoặc phiên đã bị thu hồi',
      );
    }
    return { revoked: true };
  }

  // --- Admin User Management ---
  async listAdminUsers(query: AdminListUsersQuery): Promise<PaginatedResult<PublicUserView>> {
    const { items, total } = await this.usersRepository.listPaginated({
      page: query.page,
      limit: query.limit,
      search: query.search,
      status: query.status,
    });

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async createAdminUser(
    actor: AuthenticatedUser,
    input: AdminCreateUserInput,
    meta: RequestMeta,
  ): Promise<PublicUserView> {
    if (await this.usersRepository.existsByEmail(input.email)) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.USER_EMAIL_ALREADY_EXISTS,
        'Email đã tồn tại trong hệ thống',
      );
    }

    if (input.phone && (await this.usersRepository.existsByPhone(input.phone))) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.USER_PHONE_ALREADY_EXISTS,
        'Số điện thoại đã tồn tại trong hệ thống',
      );
    }

    const userId = generateUuidV7();
    const isInviteFlow = !input.password;
    const rawPassword = input.password ?? generateOpaqueToken(24);
    const passwordHash = await hashPassword(rawPassword);

    let rawSetupToken: string | undefined;
    const expiresInMinutes = this.config.get('PASSWORD_RESET_TTL_MINUTES');
    let setupToken: { id: string; tokenHash: string; expiresAt: Date } | undefined;

    if (isInviteFlow) {
      rawSetupToken = generateOpaqueToken(32);
      setupToken = {
        id: generateUuidV7(),
        tokenHash: sha256Hex(rawSetupToken),
        expiresAt: new Date(Date.now() + expiresInMinutes * 60 * 1000),
      };
    }

    const created = await this.usersRepository.createWithOptionalSetupToken({
      id: userId,
      email: input.email,
      fullName: input.fullName,
      phone: input.phone,
      passwordHash,
      setupToken,
    });

    if (rawSetupToken) {
      const eventPayload: AdminUserInvitedEvent = {
        userId: created.id,
        email: created.email,
        fullName: created.fullName,
        rawSetupToken,
        expiresInMinutes,
      };
      this.eventEmitter.emit(AUTH_EVENTS.ADMIN_USER_INVITED, eventPayload);
    }

    await this.auditService.record({
      actorId: actor.id,
      action: 'ADMIN_USER_CREATED',
      entityType: 'user',
      entityId: created.id,
      metadata: { email: created.email, invited: isInviteFlow },
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return created;
  }

  async updateUserStatus(
    actor: AuthenticatedUser,
    targetUserId: string,
    input: AdminUpdateUserStatusInput,
    meta: RequestMeta,
  ): Promise<PublicUserView> {
    if (actor.id === targetUserId && input.status === 'SUSPENDED') {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ERROR_CODES.USER_CANNOT_SUSPEND_SELF,
        'Bạn không thể tự khóa tài khoản của chính mình',
      );
    }

    const existing = await this.usersRepository.findPublicById(targetUserId);
    if (!existing) {
      throw new AppException(HttpStatus.NOT_FOUND, ERROR_CODES.USER_NOT_FOUND, 'Không tìm thấy tài khoản');
    }

    const updated = await this.usersRepository.updateStatusAndRevokeIfSuspended(
      targetUserId,
      input.status,
    );

    await this.auditService.record({
      actorId: actor.id,
      action: 'ADMIN_USER_STATUS_UPDATED',
      entityType: 'user',
      entityId: targetUserId,
      metadata: { from: existing.status, to: input.status },
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return updated;
  }
}
