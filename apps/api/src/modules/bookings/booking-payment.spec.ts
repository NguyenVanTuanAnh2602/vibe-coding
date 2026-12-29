import { describe, expect, it } from 'vitest';
import { assertValidPaymentTransition } from './booking-payment';

const DEPOSIT = 1_950_000;

describe('booking-payment', () => {
  it('allows recording a deposit, then full payment, or full payment directly', () => {
    expect(() => assertValidPaymentTransition('UNPAID', 'DEPOSIT_PAID', DEPOSIT)).not.toThrow();
    expect(() => assertValidPaymentTransition('DEPOSIT_PAID', 'PAID', DEPOSIT)).not.toThrow();
    expect(() => assertValidPaymentTransition('UNPAID', 'PAID', DEPOSIT)).not.toThrow();
  });

  it('allows correcting a mistaken record', () => {
    expect(() => assertValidPaymentTransition('PAID', 'DEPOSIT_PAID', DEPOSIT)).not.toThrow();
    expect(() => assertValidPaymentTransition('PAID', 'UNPAID', DEPOSIT)).not.toThrow();
    expect(() => assertValidPaymentTransition('DEPOSIT_PAID', 'UNPAID', DEPOSIT)).not.toThrow();
  });

  it('rejects unchanged status and any change to a refunded booking', () => {
    expect(() => assertValidPaymentTransition('PAID', 'PAID', DEPOSIT)).toThrow(/Không thể chuyển/);
    expect(() => assertValidPaymentTransition('REFUNDED', 'PAID', DEPOSIT)).toThrow(
      /Không thể chuyển/,
    );
  });

  it('rejects a deposit on bookings without one, but still allows full payment', () => {
    expect(() => assertValidPaymentTransition('UNPAID', 'DEPOSIT_PAID', 0)).toThrow(
      /không yêu cầu đặt cọc/,
    );
    expect(() => assertValidPaymentTransition('UNPAID', 'PAID', 0)).not.toThrow();
  });
});
