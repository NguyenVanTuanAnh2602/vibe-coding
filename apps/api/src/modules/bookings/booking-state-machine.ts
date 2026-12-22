import { HttpStatus } from '@nestjs/common';
import {
  BOOKING_STATUS_TRANSITIONS,
  ERROR_CODES,
  type BookingStatus,
} from '@media-booking/shared';
import { AppException } from '../../common/errors/app.exception';

export function canTransitionBookingStatus(
  from: BookingStatus,
  to: BookingStatus,
): boolean {
  const allowed = BOOKING_STATUS_TRANSITIONS[from];
  return allowed.includes(to);
}

export function assertValidBookingTransition(
  from: BookingStatus,
  to: BookingStatus,
): void {
  if (!canTransitionBookingStatus(from, to)) {
    throw new AppException(
      HttpStatus.BAD_REQUEST,
      ERROR_CODES.BOOKING_INVALID_STATUS_TRANSITION,
      `Không thể chuyển trạng thái đơn từ ${from} sang ${to}`,
    );
  }
}
