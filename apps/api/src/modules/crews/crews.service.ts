import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  type CreateCrewInput,
  type UpdateCrewInput,
} from '@media-booking/shared';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AppException } from '../../common/errors/app.exception';
import { generateUuidV7 } from '../../common/utils/uuid.util';
import type { PrismaTransactionClient } from '../../infrastructure/database/prisma.service';
import { CACHE_KEYS } from '../../infrastructure/redis/cache-keys';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { AuditService } from '../audit/audit.service';
import type { RequestMeta } from '../users/users.service';
import { CrewsRepository } from './crews.repository';

@Injectable()
export class CrewsService {
  constructor(
    private readonly crewsRepository: CrewsRepository,
    private readonly redis: RedisService,
    private readonly auditService: AuditService,
  ) {}

  // --- Public cross-module methods ---
  async getActiveCrews(tx?: PrismaTransactionClient) {
    return this.crewsRepository.findActiveCrews(tx);
  }

  async getActiveCrewCount(tx?: PrismaTransactionClient): Promise<number> {
    return this.crewsRepository.countActiveCrews(tx);
  }

  async findActiveCrewById(id: string, tx?: PrismaTransactionClient) {
    const crew = await this.crewsRepository.findById(id, tx);
    if (!crew || !crew.isActive) return null;
    return crew;
  }

  // --- Admin Crew Management ---
  async listAllCrews() {
    return this.crewsRepository.findAll();
  }

  async createCrew(
    actor: AuthenticatedUser,
    input: CreateCrewInput,
    meta: RequestMeta,
  ) {
    if (await this.crewsRepository.existsByCode(input.code)) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.CREW_CODE_EXISTS,
        `Mã ekip "${input.code}" đã tồn tại`,
      );
    }

    const created = await this.crewsRepository.create({
      id: generateUuidV7(),
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    });

    await this.redis.deleteByPattern(CACHE_KEYS.availabilityPattern);

    await this.auditService.record({
      actorId: actor.id,
      action: 'CREW_CREATED',
      entityType: 'crew',
      entityId: created.id,
      metadata: { code: created.code, name: created.name },
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return created;
  }

  async updateCrew(
    actor: AuthenticatedUser,
    id: string,
    input: UpdateCrewInput,
    meta: RequestMeta,
  ) {
    const existing = await this.crewsRepository.findById(id);
    if (!existing) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.CREW_NOT_FOUND,
        'Không tìm thấy ekip',
      );
    }

    if (input.code && (await this.crewsRepository.existsByCode(input.code, id))) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.CREW_CODE_EXISTS,
        `Mã ekip "${input.code}" đã tồn tại`,
      );
    }

    const updated = await this.crewsRepository.update(id, {
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    });

    await this.redis.deleteByPattern(CACHE_KEYS.availabilityPattern);

    await this.auditService.record({
      actorId: actor.id,
      action: 'CREW_UPDATED',
      entityType: 'crew',
      entityId: id,
      metadata: { isActive: updated.isActive },
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return updated;
  }
}
