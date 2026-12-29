import { Body, Controller, Get, Param, Patch, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  adminListBookingsQuerySchema,
  adminUpdateBookingPaymentSchema,
  adminUpdateBookingSchema,
  adminUpdateBookingStatusSchema,
  uuidSchema,
  type AdminListBookingsQuery,
  type AdminUpdateBookingInput,
  type AdminUpdateBookingPaymentInput,
  type AdminUpdateBookingStatusInput,
} from '@media-booking/shared';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { RequestWithId } from '../../common/interceptors/request-id.interceptor';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { BookingsService } from './bookings.service';

@ApiTags('Admin — Bookings & Verification')
@ApiBearerAuth('access-token')
@Roles('ADMIN')
@Controller('admin/bookings')
export class AdminBookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách toàn bộ đơn đặt lịch (lọc theo trạng thái, loại sự kiện, ngày, tìm kiếm)' })
  list(
    @Query(new ZodValidationPipe(adminListBookingsQuerySchema)) query: AdminListBookingsQuery,
  ) {
    return this.bookingsService.listAdminBookings(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết đầy đủ một đơn đặt lịch kèm ghi chú nội bộ CSKH & lịch sử trạng thái' })
  getById(@Param('id', new ZodValidationPipe(uuidSchema)) id: string) {
    return this.bookingsService.getAdminBookingById(id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'CSKH/Admin xác minh, duyệt, từ chối, hủy hoặc hoàn thành đơn đặt lịch' })
  updateStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(adminUpdateBookingStatusSchema))
    body: AdminUpdateBookingStatusInput,
    @Req() req: RequestWithId,
  ) {
    return this.bookingsService.updateBookingStatus(id, body, actor, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Patch(':id/payment')
  @ApiOperation({ summary: 'Nhân viên ghi nhận khách đã cọc / đã trả đủ, hoặc sửa lại khi ghi nhầm' })
  updatePayment(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(adminUpdateBookingPaymentSchema))
    body: AdminUpdateBookingPaymentInput,
    @Req() req: RequestWithId,
  ) {
    return this.bookingsService.updateBookingPayment(id, body, actor, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật phân công ekip, báo giá, ghi chú nội bộ hoặc dời giờ hẹn' })
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(adminUpdateBookingSchema)) body: AdminUpdateBookingInput,
    @Req() req: RequestWithId,
  ) {
    return this.bookingsService.updateAdminBooking(id, body, actor, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }
}
