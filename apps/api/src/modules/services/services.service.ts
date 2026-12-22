import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  type CreateServiceCategoryInput,
  type CreateServiceInput,
  type ListServicesQuery,
  type UpdateServiceCategoryInput,
  type UpdateServiceInput,
} from '@media-booking/shared';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AppException } from '../../common/errors/app.exception';
import type { PaginatedResult } from '../../common/interceptors/response-envelope.interceptor';
import { toVietnameseSlug } from '../../common/utils/slug.util';
import { generateUuidV7 } from '../../common/utils/uuid.util';
import { AuditService } from '../audit/audit.service';
import type { RequestMeta } from '../users/users.service';
import { ServicesRepository, type ServiceView } from './services.repository';

@Injectable()
export class ServicesService {
  constructor(
    private readonly servicesRepository: ServicesRepository,
    private readonly auditService: AuditService,
  ) {}

  // --- Public cross-module methods ---
  async findActiveServiceById(id: string): Promise<ServiceView | null> {
    const service = await this.servicesRepository.findServiceById(id);
    if (!service || !service.isActive) return null;
    return service;
  }

  async findServiceByIdOrThrow(id: string): Promise<ServiceView> {
    const service = await this.servicesRepository.findServiceById(id);
    if (!service) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.SERVICE_NOT_FOUND,
        'Không tìm thấy gói dịch vụ',
      );
    }
    return service;
  }

  // --- Public Catalog ---
  async listCategories(includeInactive = false) {
    const categories = await this.servicesRepository.listCategories(includeInactive);
    return categories.map(({ _count, ...cat }) => ({
      ...cat,
      activeServiceCount: _count.services,
    }));
  }

  async listServices(
    query: ListServicesQuery,
    allowIncludeInactive = false,
  ): Promise<PaginatedResult<ServiceView>> {
    const includeInactive = allowIncludeInactive && Boolean(query.includeInactive);
    const { items, total } = await this.servicesRepository.listServices({
      page: query.page,
      limit: query.limit,
      categorySlug: query.categorySlug,
      eventType: query.eventType,
      search: query.search,
      includeInactive,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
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

  async getServiceBySlug(slug: string): Promise<ServiceView> {
    const service = await this.servicesRepository.findServiceBySlug(slug, false);
    if (!service) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.SERVICE_NOT_FOUND,
        'Không tìm thấy gói dịch vụ',
      );
    }
    return service;
  }

  // --- Admin Categories CRUD ---
  async createCategory(
    actor: AuthenticatedUser,
    input: CreateServiceCategoryInput,
    meta: RequestMeta,
  ) {
    const slug = input.slug ?? toVietnameseSlug(input.name);
    if (await this.servicesRepository.existsCategorySlug(slug)) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.SERVICE_CATEGORY_SLUG_EXISTS,
        `Slug danh mục "${slug}" đã tồn tại`,
      );
    }

    const created = await this.servicesRepository.createCategory({
      id: generateUuidV7(),
      name: input.name,
      slug,
      description: input.description ?? null,
      icon: input.icon ?? null,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    });

    await this.auditService.record({
      actorId: actor.id,
      action: 'SERVICE_CATEGORY_CREATED',
      entityType: 'service_category',
      entityId: created.id,
      metadata: { slug: created.slug, name: created.name },
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return created;
  }

  async updateCategory(
    actor: AuthenticatedUser,
    id: string,
    input: UpdateServiceCategoryInput,
    meta: RequestMeta,
  ) {
    const existing = await this.servicesRepository.findCategoryById(id);
    if (!existing) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.SERVICE_CATEGORY_NOT_FOUND,
        'Không tìm thấy danh mục dịch vụ',
      );
    }

    if (input.slug && (await this.servicesRepository.existsCategorySlug(input.slug, id))) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.SERVICE_CATEGORY_SLUG_EXISTS,
        `Slug danh mục "${input.slug}" đã tồn tại`,
      );
    }

    const updated = await this.servicesRepository.updateCategory(id, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    });

    await this.auditService.record({
      actorId: actor.id,
      action: 'SERVICE_CATEGORY_UPDATED',
      entityType: 'service_category',
      entityId: id,
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return updated;
  }

  async deleteCategory(actor: AuthenticatedUser, id: string, meta: RequestMeta) {
    const existing = await this.servicesRepository.findCategoryById(id);
    if (!existing) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.SERVICE_CATEGORY_NOT_FOUND,
        'Không tìm thấy danh mục dịch vụ',
      );
    }

    const activeCount = await this.servicesRepository.countActiveServicesInCategory(id);
    if (activeCount > 0) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.SERVICE_CATEGORY_HAS_ACTIVE_SERVICES,
        `Không thể xóa danh mục đang có ${activeCount} gói dịch vụ hoạt động`,
      );
    }

    await this.servicesRepository.softDeleteCategory(id);

    await this.auditService.record({
      actorId: actor.id,
      action: 'SERVICE_CATEGORY_DELETED',
      entityType: 'service_category',
      entityId: id,
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return { deleted: true };
  }

  // --- Admin Services CRUD ---
  async createService(
    actor: AuthenticatedUser,
    input: CreateServiceInput,
    meta: RequestMeta,
  ): Promise<ServiceView> {
    const category = await this.servicesRepository.findCategoryById(input.categoryId);
    if (!category) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.SERVICE_CATEGORY_NOT_FOUND,
        'Danh mục dịch vụ không tồn tại',
      );
    }

    const slug = input.slug ?? toVietnameseSlug(input.name);
    if (await this.servicesRepository.existsServiceSlug(slug)) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.SERVICE_SLUG_EXISTS,
        `Slug gói dịch vụ "${slug}" đã tồn tại`,
      );
    }

    const created = await this.servicesRepository.createService({
      id: generateUuidV7(),
      categoryId: input.categoryId,
      slug,
      name: input.name,
      shortDescription: input.shortDescription,
      description: input.description,
      eventTypes: input.eventTypes,
      basePriceVnd: BigInt(input.basePriceVnd),
      depositPercent: input.depositPercent,
      defaultDurationMinutes: input.defaultDurationMinutes,
      bufferBeforeMinutes: input.bufferBeforeMinutes,
      bufferAfterMinutes: input.bufferAfterMinutes,
      thumbnailUrl: input.thumbnailUrl ?? null,
      deliverables: input.deliverables,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    });

    await this.auditService.record({
      actorId: actor.id,
      action: 'SERVICE_CREATED',
      entityType: 'service',
      entityId: created.id,
      metadata: { slug: created.slug, basePriceVnd: created.basePriceVnd },
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return created;
  }

  async updateService(
    actor: AuthenticatedUser,
    id: string,
    input: UpdateServiceInput,
    meta: RequestMeta,
  ): Promise<ServiceView> {
    await this.findServiceByIdOrThrow(id);

    if (input.categoryId) {
      const cat = await this.servicesRepository.findCategoryById(input.categoryId);
      if (!cat) {
        throw new AppException(
          HttpStatus.NOT_FOUND,
          ERROR_CODES.SERVICE_CATEGORY_NOT_FOUND,
          'Danh mục dịch vụ không tồn tại',
        );
      }
    }

    if (input.slug && (await this.servicesRepository.existsServiceSlug(input.slug, id))) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.SERVICE_SLUG_EXISTS,
        `Slug gói dịch vụ "${input.slug}" đã tồn tại`,
      );
    }

    const updated = await this.servicesRepository.updateService(id, {
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.shortDescription !== undefined ? { shortDescription: input.shortDescription } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.eventTypes !== undefined ? { eventTypes: input.eventTypes } : {}),
      ...(input.basePriceVnd !== undefined ? { basePriceVnd: BigInt(input.basePriceVnd) } : {}),
      ...(input.depositPercent !== undefined ? { depositPercent: input.depositPercent } : {}),
      ...(input.defaultDurationMinutes !== undefined
        ? { defaultDurationMinutes: input.defaultDurationMinutes }
        : {}),
      ...(input.bufferBeforeMinutes !== undefined
        ? { bufferBeforeMinutes: input.bufferBeforeMinutes }
        : {}),
      ...(input.bufferAfterMinutes !== undefined
        ? { bufferAfterMinutes: input.bufferAfterMinutes }
        : {}),
      ...(input.thumbnailUrl !== undefined ? { thumbnailUrl: input.thumbnailUrl } : {}),
      ...(input.deliverables !== undefined ? { deliverables: input.deliverables } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    });

    await this.auditService.record({
      actorId: actor.id,
      action: 'SERVICE_UPDATED',
      entityType: 'service',
      entityId: id,
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return updated;
  }

  async deleteService(actor: AuthenticatedUser, id: string, meta: RequestMeta) {
    await this.findServiceByIdOrThrow(id);
    await this.servicesRepository.softDeleteService(id);

    await this.auditService.record({
      actorId: actor.id,
      action: 'SERVICE_DELETED',
      entityType: 'service',
      entityId: id,
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return { deleted: true };
  }
}
