import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  createGuestBookingSchema,
  lookupBookingSchema,
  type CreateGuestBookingInput,
  type LookupBookingInput,
} from '@media-booking/shared';
import { Idempotent } from '../../common/decorators/idempotent.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { RequestWithId } from '../../common/interceptors/request-id.interceptor';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { BookingsService } from './bookings.service';

@ApiTags('Public — Guest Bookings')
@Public()
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @Idempotent()
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'Mã định danh duy nhất (UUID) chống tạo đơn trùng khi khách bấm gửi lại',
  })
  @ApiOperation({
    summary:
      'Khách hàng (Guest) gửi yêu cầu đặt lịch (bắt buộc họ tên, SĐT, địa chỉ, mô tả; tự động tính buffer ±1h)',
  })
  createGuestBooking(
    @Body(new ZodValidationPipe(createGuestBookingSchema)) body: CreateGuestBookingInput,
    @Req() req: RequestWithId,
  ) {
    return this.bookingsService.createGuestBooking(body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Post('lookup')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({ summary: 'Tra cứu trạng thái đơn đặt lịch bằng Mã đơn + Số điện thoại' })
  lookup(@Body(new ZodValidationPipe(lookupBookingSchema)) body: LookupBookingInput) {
    return this.bookingsService.lookupGuestBooking(body);
  }
}
