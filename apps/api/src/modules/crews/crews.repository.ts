import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService, type PrismaTransactionClient } from '../../infrastructure/database/prisma.service';

@Injectable()
export class CrewsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.crew.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    });
  }

  async findActiveCrews(tx?: PrismaTransactionClient) {
    const db = tx ?? this.prisma;
    return db.crew.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    });
  }

  async countActiveCrews(tx?: PrismaTransactionClient): Promise<number> {
    const db = tx ?? this.prisma;
    return db.crew.count({
      where: { deletedAt: null, isActive: true },
    });
  }

  async findById(id: string, tx?: PrismaTransactionClient) {
    const db = tx ?? this.prisma;
    return db.crew.findFirst({
      where: { id, deletedAt: null },
    });
  }

  async existsByCode(code: string, excludeId?: string): Promise<boolean> {
    const found = await this.prisma.crew.findFirst({
      where: {
        code,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    return Boolean(found);
  }

  async create(data: Prisma.CrewUncheckedCreateInput) {
    return this.prisma.crew.create({ data });
  }

  async update(id: string, data: Prisma.CrewUncheckedUpdateInput) {
    return this.prisma.crew.update({ where: { id }, data });
  }
}
