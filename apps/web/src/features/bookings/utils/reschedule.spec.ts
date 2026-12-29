import { describe, expect, it } from 'vitest';
import { adminUpdateBookingSchema } from '@media-booking/shared';
import {
  buildReschedulePayload,
  canReschedule,
  getRescheduleDefaults,
  shiftEndTime,
  validateReschedule,
} from './reschedule';

const CREW_ID = '01a2bdd1-6020-75f2-8a6e-e0ff6302735a';
const NOW = new Date('2027-06-01T00:00:00Z');

const current = getRescheduleDefaults({
  // 23:30Z on the 14th is already 06:30 on the 15th in Vietnam
  serviceStartAt: '2027-06-14T23:30:00.000Z',
  serviceEndAt: '2027-06-15T02:00:00.000Z',
  assignedCrew: { id: CREW_ID, code: 'CREW-01', name: 'Ekip 1' },
});

describe('reschedule form', () => {
  it('prefills with Vietnam date & time, not UTC', () => {
    expect(current).toEqual({
      date: '2027-06-15',
      startTime: '06:30',
      endTime: '09:00',
      crewId: CREW_ID,
    });
  });

  it('only offers rescheduling before the event starts or the booking is closed', () => {
    expect(canReschedule('PENDING')).toBe(true);
    expect(canReschedule('CONFIRMED')).toBe(true);
    for (const status of ['IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED'] as const) {
      expect(canReschedule(status)).toBe(false);
    }
  });

  it('keeps the event length when the start time moves, unless it would cross midnight', () => {
    expect(shiftEndTime('08:00', '10:30', '14:00')).toBe('16:30');
    expect(shiftEndTime('08:00', '10:30', '23:00')).toBe('10:30');
    expect(shiftEndTime('08:00', '10:30', '')).toBe('10:30');
  });

  it('explains invalid input', () => {
    const next = { ...current, date: '2027-06-16' };
    expect(validateReschedule(next, current, NOW)).toBeNull();
    expect(validateReschedule(current, current, NOW)).toBe(
      'admin.bookings.reschedule.unchangedError',
    );
    expect(validateReschedule({ ...next, endTime: '' }, current, NOW)).toBe(
      'admin.bookings.reschedule.missingTimeError',
    );
    expect(validateReschedule({ ...next, endTime: '06:30' }, current, NOW)).toBe(
      'admin.bookings.reschedule.endBeforeStartError',
    );
    expect(validateReschedule({ ...next, date: '2027-05-01' }, current, NOW)).toBe(
      'admin.bookings.reschedule.pastError',
    );
  });

  it('builds a payload the API accepts, in Vietnam time', () => {
    const payload = buildReschedulePayload({ ...current, date: '2027-06-16', crewId: '' });
    expect(payload).toEqual({
      serviceStartAt: '2027-06-16T06:30:00+07:00',
      serviceEndAt: '2027-06-16T09:00:00+07:00',
      assignedCrewId: null,
    });
    expect(adminUpdateBookingSchema.safeParse(payload).success).toBe(true);
  });
});
