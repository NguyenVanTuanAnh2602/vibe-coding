import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createCalendarBlockSchema,
  listCalendarBlocksQuerySchema,
  updateOperatingHoursSchema,
  uuidSchema,
  type CreateCalendarBlockInput,
  type ListCalendarBlocksQuery,
  type UpdateOperatingHoursInput,
} from '@media-booking/shared';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { RequestWithId } from '../../common/interceptors/request-id.interceptor';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AvailabilityService } from './availability.service';

@ApiTags('Admin — Availability & Calendar Blocks')
@ApiBearerAuth('access-token')
@Roles('ADMIN')
@Controller('admin')
export class AdminAvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Get('operating-hours')
  @ApiOperation({ summary: 'Xem giờ phục vụ theo 7 ngày trong tuần' })
  getOperatingHours() {
    return this.availabilityService.getOperatingHours();
  }

  @Put('operating-hours')
  @ApiOperation({ summary: 'Cập nhật giờ phục vụ cho 7 ngày trong tuần' })
  updateOperatingHours(
    @CurrentUser() actor: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateOperatingHoursSchema)) body: UpdateOperatingHoursInput,
    @Req() req: RequestWithId,
  ) {
    return this.availabilityService.updateOperatingHours(actor, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Get('calendar-blocks')
  @ApiOperation({ summary: 'Danh sách khung giờ khóa lịch (toàn studio hoặc theo ekip)' })
  listBlocks(
    @Query(new ZodValidationPipe(listCalendarBlocksQuerySchema)) query: ListCalendarBlocksQuery,
  ) {
    return this.availabilityService.listCalendarBlocks(query);
  }

  @Post('calendar-blocks')
  @ApiOperation({ summary: 'Tạo lịch khóa (nghỉ lễ, bảo trì thiết bị hoặc khóa 1 ekip)' })
  createBlock(
    @CurrentUser() actor: AuthenticatedUser,
    @Body(new ZodValidationPipe(createCalendarBlockSchema)) body: CreateCalendarBlockInput,
    @Req() req: RequestWithId,
  ) {
    return this.availabilityService.createCalendarBlock(actor, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Delete('calendar-blocks/:id')
  @ApiOperation({ summary: 'Xóa lịch khóa' })
  deleteBlock(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Req() req: RequestWithId,
  ) {
    return this.availabilityService.deleteCalendarBlock(actor, id, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }
}
