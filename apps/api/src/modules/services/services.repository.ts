import { Injectable } from '@nestjs/common';
import type { Prisma, Service, ServiceCategory } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

export interface ServiceView {
  id: string;
  categoryId: string;
  category?: {
    id: string;
    slug: string;
    name: string;
    icon: string | null;
  };
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  eventTypes: string[];
  basePriceVnd: number;
  depositPercent: number;
  defaultDurationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  thumbnailUrl: string | null;
  deliverables: string[];
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

type ServiceWithCategory = Service & {
  category?: Pick<ServiceCategory, 'id' | 'slug' | 'name' | 'icon'>;
};

export function mapServiceToView(record: ServiceWithCategory): ServiceView {
  return {
    id: record.id,
    categoryId: record.categoryId,
    ...(record.category ? { category: record.category } : {}),
    slug: record.slug,
    name: record.name,
    shortDescription: record.shortDescription,
    description: record.description,
    eventTypes: record.eventTypes,
    basePriceVnd: Number(record.basePriceVnd),
    depositPercent: record.depositPercent,
    defaultDurationMinutes: record.defaultDurationMinutes,
    bufferBeforeMinutes: record.bufferBeforeMinutes,
    bufferAfterMinutes: record.bufferAfterMinutes,
    thumbnailUrl: record.thumbnailUrl,
    deliverables: Array.isArray(record.deliverables) ? (record.deliverables as string[]) : [],
    sortOrder: record.sortOrder,
    isActive: record.isActive,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

@Injectable()
export class ServicesRepository {
  constructor(private readonly prisma: PrismaService) {}

  // --- Categories ---
  async listCategories(includeInactive: boolean) {
    return this.prisma.serviceCategory.findMany({
      where: {
        deletedAt: null,
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: {
        _count: {
          select: {
            services: {
              where: { deletedAt: null, isActive: true },
            },
          },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async findCategoryById(id: string) {
    return this.prisma.serviceCategory.findFirst({
      where: { id, deletedAt: null },
    });
  }

  async existsCategorySlug(slug: string, excludeId?: string): Promise<boolean> {
    const found = await this.prisma.serviceCategory.findFirst({
      where: {
        slug,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    return Boolean(found);
  }

  async countActiveServicesInCategory(categoryId: string): Promise<number> {
    return this.prisma.service.count({
      where: { categoryId, deletedAt: null, isActive: true },
    });
  }

  async createCategory(data: Prisma.ServiceCategoryUncheckedCreateInput) {
    return this.prisma.serviceCategory.create({ data });
  }

  async updateCategory(id: string, data: Prisma.ServiceCategoryUncheckedUpdateInput) {
    return this.prisma.serviceCategory.update({ where: { id }, data });
  }

  async softDeleteCategory(id: string) {
    return this.prisma.serviceCategory.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  // --- Services ---
  async listServices(params: {
    page: number;
    limit: number;
    categorySlug?: string;
    eventType?: string;
    search?: string;
    includeInactive: boolean;
    sortBy: 'sortOrder' | 'basePriceVnd' | 'createdAt' | 'name';
    sortOrder: 'asc' | 'desc';
  }): Promise<{ items: ServiceView[]; total: number }> {
    const where: Prisma.ServiceWhereInput = {
      deletedAt: null,
      ...(params.includeInactive ? {} : { isActive: true }),
      ...(params.categorySlug
        ? { category: { slug: params.categorySlug, deletedAt: null } }
        : {}),
      ...(params.eventType ? { eventTypes: { has: params.eventType } } : {}),
      ...(params.search
        ? {
            OR: [
              { name: { contains: params.search, mode: 'insensitive' } },
              { shortDescription: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.service.findMany({
        where,
        include: {
          category: {
            select: { id: true, slug: true, name: true, icon: true },
          },
        },
        orderBy: [{ [params.sortBy]: params.sortOrder }, { createdAt: 'desc' }],
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      this.prisma.service.count({ where }),
    ]);

    return {
      items: rows.map(mapServiceToView),
      total,
    };
  }

  async findServiceBySlug(slug: string, includeInactive: boolean): Promise<ServiceView | null> {
    const record = await this.prisma.service.findFirst({
      where: {
        slug,
        deletedAt: null,
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: {
        category: {
          select: { id: true, slug: true, name: true, icon: true },
        },
      },
    });
    return record ? mapServiceToView(record) : null;
  }

  async findServiceById(id: string): Promise<ServiceView | null> {
    const record = await this.prisma.service.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: {
          select: { id: true, slug: true, name: true, icon: true },
        },
      },
    });
    return record ? mapServiceToView(record) : null;
  }

  async existsServiceSlug(slug: string, excludeId?: string): Promise<boolean> {
    const found = await this.prisma.service.findFirst({
      where: {
        slug,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    return Boolean(found);
  }

  async createService(data: Prisma.ServiceUncheckedCreateInput): Promise<ServiceView> {
    const created = await this.prisma.service.create({
      data,
      include: {
        category: {
          select: { id: true, slug: true, name: true, icon: true },
        },
      },
    });
    return mapServiceToView(created);
  }

  async updateService(id: string, data: Prisma.ServiceUncheckedUpdateInput): Promise<ServiceView> {
    const updated = await this.prisma.service.update({
      where: { id },
      data,
      include: {
        category: {
          select: { id: true, slug: true, name: true, icon: true },
        },
      },
    });
    return mapServiceToView(updated);
  }

  async softDeleteService(id: string): Promise<void> {
    await this.prisma.service.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }
}
