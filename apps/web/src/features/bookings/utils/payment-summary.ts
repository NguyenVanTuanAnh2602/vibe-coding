import type { PaymentStatus } from '@media-booking/shared';

export interface PaymentSummary {
  receivedVnd: number;
  remainingVnd: number;
}

export function getPaymentSummary(booking: {
  paymentStatus: PaymentStatus;
  quotedPriceVnd: number;
  depositAmountVnd: number;
}): PaymentSummary {
  const { paymentStatus, quotedPriceVnd, depositAmountVnd } = booking;
  if (paymentStatus === 'PAID') return { receivedVnd: quotedPriceVnd, remainingVnd: 0 };
  if (paymentStatus === 'DEPOSIT_PAID') {
    return {
      receivedVnd: depositAmountVnd,
      remainingVnd: Math.max(0, quotedPriceVnd - depositAmountVnd),
    };
  }
  return { receivedVnd: 0, remainingVnd: paymentStatus === 'REFUNDED' ? 0 : quotedPriceVnd };
}
