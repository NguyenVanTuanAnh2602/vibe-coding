import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { listServicesQuerySchema, type ListServicesQuery } from '@media-booking/shared';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ServicesService } from './services.service';

@ApiTags('Public — Service Catalog')
@Public()
@Controller()
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get('service-categories')
  @ApiOperation({ summary: 'Danh sách danh mục dịch vụ đang hoạt động' })
  listCategories() {
    return this.servicesService.listCategories(false);
  }

  @Get('services')
  @ApiOperation({ summary: 'Danh sách gói dịch vụ (phân trang, lọc theo danh mục & loại sự kiện)' })
  listServices(
    @Query(new ZodValidationPipe(listServicesQuerySchema)) query: ListServicesQuery,
  ) {
    return this.servicesService.listServices(query, false);
  }

  @Get('services/:slug')
  @ApiOperation({ summary: 'Chi tiết một gói dịch vụ theo slug' })
  getServiceBySlug(@Param('slug') slug: string) {
    return this.servicesService.getServiceBySlug(slug);
  }
}
