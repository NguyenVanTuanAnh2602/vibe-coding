import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { generateUuidV7 } from '../../common/utils/uuid.util';
import { PrismaService } from '../../infrastructure/database/prisma.service';

export interface AuditLogInput {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  requestId?: string | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(input: AuditLogInput): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          id: generateUuidV7(),
          actorId: input.actorId ?? null,
          action: input.action,
          entityType: input.entityType,
          entityId: input.entityId ?? null,
          metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
          ipAddress: input.ipAddress ?? null,
          requestId: input.requestId ?? null,
        },
      });
    } catch (error) {
      this.logger.error(
        { err: error, action: input.action, entityType: input.entityType },
        'Failed to persist audit log entry',
      );
    }
  }
}
