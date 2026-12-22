import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  calendarAvailabilityQuerySchema,
  checkAvailabilitySchema,
  dayAvailabilityQuerySchema,
  type CalendarAvailabilityQuery,
  type CheckAvailabilityInput,
  type DayAvailabilityQuery,
} from '@media-booking/shared';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AvailabilityService } from './availability.service';

@ApiTags('Public — Calendar & Availability')
@Public()
@Controller('availability')
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Get('calendar')
  @ApiOperation({ summary: 'Tổng quan trạng thái lịch theo khoảng ngày (tối đa 62 ngày)' })
  getCalendar(
    @Query(new ZodValidationPipe(calendarAvailabilityQuerySchema))
    query: CalendarAvailabilityQuery,
  ) {
    return this.availabilityService.getCalendarOverview(query);
  }

  @Get('day')
  @ApiOperation({
    summary: 'Timeline khung giờ trống/bận trong ngày (đã tính buffer ±1h, ẩn thông tin khách khác)',
  })
  getDay(@Query(new ZodValidationPipe(dayAvailabilityQuerySchema)) query: DayAvailabilityQuery) {
    return this.availabilityService.getDayTimeline(query);
  }

  @Post('check')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Kiểm tra tức thì khả năng nhận lịch cho khoảng thời gian khách tự chọn',
  })
  check(@Body(new ZodValidationPipe(checkAvailabilitySchema)) body: CheckAvailabilityInput) {
    return this.availabilityService.checkAvailabilityForPublicRequest(body);
  }
}
