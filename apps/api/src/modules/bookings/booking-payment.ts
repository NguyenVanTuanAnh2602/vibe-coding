import { HttpStatus } from '@nestjs/common';
import {
  ERROR_CODES,
  PAYMENT_STATUS_TRANSITIONS,
  type PaymentStatus,
} from '@media-booking/shared';
import { AppException } from '../../common/errors/app.exception';

const PAYMENT_STATUS_LABELS_VI: Record<PaymentStatus, string> = {
  UNPAID: 'Chưa thanh toán',
  DEPOSIT_PAID: 'Đã cọc',
  PAID: 'Đã trả đủ',
  REFUNDED: 'Đã hoàn tiền',
};

export function assertValidPaymentTransition(
  from: PaymentStatus,
  to: PaymentStatus,
  depositAmountVnd: number,
): void {
  if (!PAYMENT_STATUS_TRANSITIONS[from].includes(to)) {
    throw new AppException(
      HttpStatus.BAD_REQUEST,
      ERROR_CODES.BOOKING_INVALID_PAYMENT_TRANSITION,
      `Không thể chuyển thanh toán từ "${PAYMENT_STATUS_LABELS_VI[from]}" sang "${PAYMENT_STATUS_LABELS_VI[to]}"`,
    );
  }

  if (to === 'DEPOSIT_PAID' && depositAmountVnd <= 0) {
    throw new AppException(
      HttpStatus.BAD_REQUEST,
      ERROR_CODES.BOOKING_INVALID_PAYMENT_TRANSITION,
      'Đơn này không yêu cầu đặt cọc nên không thể ghi nhận tiền cọc',
    );
  }
}
