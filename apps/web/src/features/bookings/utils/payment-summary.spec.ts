import { describe, expect, it } from 'vitest';
import { getPaymentSummary } from './payment-summary';

const booking = { quotedPriceVnd: 6_500_000, depositAmountVnd: 1_950_000 };

describe('getPaymentSummary', () => {
  it('shows received and remaining amounts for each payment status', () => {
    expect(getPaymentSummary({ ...booking, paymentStatus: 'UNPAID' })).toEqual({
      receivedVnd: 0,
      remainingVnd: 6_500_000,
    });
    expect(getPaymentSummary({ ...booking, paymentStatus: 'DEPOSIT_PAID' })).toEqual({
      receivedVnd: 1_950_000,
      remainingVnd: 4_550_000,
    });
    expect(getPaymentSummary({ ...booking, paymentStatus: 'PAID' })).toEqual({
      receivedVnd: 6_500_000,
      remainingVnd: 0,
    });
  });

  it('never shows a negative remaining amount when the quote drops below the deposit', () => {
    expect(
      getPaymentSummary({
        paymentStatus: 'DEPOSIT_PAID',
        quotedPriceVnd: 1_000_000,
        depositAmountVnd: 1_950_000,
      }).remainingVnd,
    ).toBe(0);
  });
});
