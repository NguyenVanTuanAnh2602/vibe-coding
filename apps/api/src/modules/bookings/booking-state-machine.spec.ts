import { describe, expect, it } from 'vitest';
import {
  assertValidBookingTransition,
  canTransitionBookingStatus,
} from './booking-state-machine';

describe('booking-state-machine', () => {
  it('allows valid workflow transitions', () => {
    expect(canTransitionBookingStatus('PENDING', 'CONFIRMED')).toBe(true);
    expect(canTransitionBookingStatus('PENDING', 'REJECTED')).toBe(true);
    expect(canTransitionBookingStatus('PENDING', 'CANCELLED')).toBe(true);
    expect(canTransitionBookingStatus('CONFIRMED', 'IN_PROGRESS')).toBe(true);
    expect(canTransitionBookingStatus('CONFIRMED', 'COMPLETED')).toBe(true);
    expect(canTransitionBookingStatus('CONFIRMED', 'CANCELLED')).toBe(true);
    expect(canTransitionBookingStatus('IN_PROGRESS', 'COMPLETED')).toBe(true);
  });

  it('rejects invalid or terminal state transitions', () => {
    expect(canTransitionBookingStatus('PENDING', 'COMPLETED')).toBe(false);
    expect(canTransitionBookingStatus('COMPLETED', 'CANCELLED')).toBe(false);
    expect(canTransitionBookingStatus('CANCELLED', 'CONFIRMED')).toBe(false);
    expect(canTransitionBookingStatus('REJECTED', 'PENDING')).toBe(false);
    expect(() => assertValidBookingTransition('COMPLETED', 'PENDING')).toThrow(
      /Không thể chuyển trạng thái/,
    );
  });
});
