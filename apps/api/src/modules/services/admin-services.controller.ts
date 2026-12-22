import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createServiceCategorySchema,
  createServiceSchema,
  listServicesQuerySchema,
  updateServiceCategorySchema,
  updateServiceSchema,
  uuidSchema,
  type CreateServiceCategoryInput,
  type CreateServiceInput,
  type ListServicesQuery,
  type UpdateServiceCategoryInput,
  type UpdateServiceInput,
} from '@media-booking/shared';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { RequestWithId } from '../../common/interceptors/request-id.interceptor';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ServicesService } from './services.service';

@ApiTags('Admin — Service Catalog')
@ApiBearerAuth('access-token')
@Roles('ADMIN')
@Controller('admin')
export class AdminServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get('service-categories')
  @ApiOperation({ summary: 'Danh sách toàn bộ danh mục dịch vụ (bao gồm ẩn)' })
  listAllCategories() {
    return this.servicesService.listCategories(true);
  }

  @Post('service-categories')
  @ApiOperation({ summary: 'Tạo danh mục dịch vụ mới' })
  createCategory(
    @CurrentUser() actor: AuthenticatedUser,
    @Body(new ZodValidationPipe(createServiceCategorySchema)) body: CreateServiceCategoryInput,
    @Req() req: RequestWithId,
  ) {
    return this.servicesService.createCategory(actor, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Patch('service-categories/:id')
  @ApiOperation({ summary: 'Cập nhật danh mục dịch vụ' })
  updateCategory(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(updateServiceCategorySchema)) body: UpdateServiceCategoryInput,
    @Req() req: RequestWithId,
  ) {
    return this.servicesService.updateCategory(actor, id, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Delete('service-categories/:id')
  @ApiOperation({ summary: 'Xóa mềm danh mục dịch vụ' })
  deleteCategory(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Req() req: RequestWithId,
  ) {
    return this.servicesService.deleteCategory(actor, id, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Get('services')
  @ApiOperation({ summary: 'Danh sách toàn bộ gói dịch vụ cho Admin' })
  listAllServices(
    @Query(new ZodValidationPipe(listServicesQuerySchema)) query: ListServicesQuery,
  ) {
    return this.servicesService.listServices({ ...query, includeInactive: true }, true);
  }

  @Post('services')
  @ApiOperation({ summary: 'Tạo gói dịch vụ mới' })
  createService(
    @CurrentUser() actor: AuthenticatedUser,
    @Body(new ZodValidationPipe(createServiceSchema)) body: CreateServiceInput,
    @Req() req: RequestWithId,
  ) {
    return this.servicesService.createService(actor, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Patch('services/:id')
  @ApiOperation({ summary: 'Cập nhật gói dịch vụ' })
  updateService(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(updateServiceSchema)) body: UpdateServiceInput,
    @Req() req: RequestWithId,
  ) {
    return this.servicesService.updateService(actor, id, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Delete('services/:id')
  @ApiOperation({ summary: 'Xóa mềm gói dịch vụ' })
  deleteService(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Req() req: RequestWithId,
  ) {
    return this.servicesService.deleteService(actor, id, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }
}
