import type { AdminUpdateBookingInput, BookingStatus } from '@media-booking/shared';
import {
  addMinutesToTimeHHmm,
  buildIsoWithVnOffset,
  computeDurationMinutes,
} from '@/features/availability/utils/time-buffer';
import { formatVnTime, toVnDateParts } from '@/lib/format';
import type { MessageKey } from '@/i18n';
import type { AdminBookingDto } from '../types';

export interface RescheduleFormValues {
  date: string;
  startTime: string;
  endTime: string;
  crewId: string;
}

const RESCHEDULABLE_STATUSES: readonly BookingStatus[] = ['PENDING', 'CONFIRMED'];

export function canReschedule(status: BookingStatus): boolean {
  return RESCHEDULABLE_STATUSES.includes(status);
}

/** Splits the booking's UTC timestamps into the Vietnam date and times shown in the form. */
export function getRescheduleDefaults(
  booking: Pick<AdminBookingDto, 'serviceStartAt' | 'serviceEndAt' | 'assignedCrew'>,
): RescheduleFormValues {
  const p = toVnDateParts(booking.serviceStartAt);
  return {
    date: `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`,
    startTime: formatVnTime(booking.serviceStartAt),
    endTime: formatVnTime(booking.serviceEndAt),
    crewId: booking.assignedCrew?.id ?? '',
  };
}

/** Moves the end time along with the start time so the event keeps its length within the day. */
export function shiftEndTime(prevStart: string, prevEnd: string, nextStart: string): string {
  if (!prevStart || !prevEnd || !nextStart) return prevEnd;
  const duration = computeDurationMinutes(prevStart, prevEnd);
  if (duration <= 0) return prevEnd;
  const shifted = addMinutesToTimeHHmm(nextStart, duration);
  return shifted.dayShift === 0 ? shifted.hhmm : prevEnd;
}

/** Catches mistakes the server cannot explain in form terms. Overlaps are always checked by the server. */
export function validateReschedule(
  values: RescheduleFormValues,
  current: RescheduleFormValues,
  now: Date = new Date(),
): MessageKey | null {
  if (!values.date || !values.startTime || !values.endTime) {
    return 'admin.bookings.reschedule.missingTimeError';
  }
  if (computeDurationMinutes(values.startTime, values.endTime) <= 0) {
    return 'admin.bookings.reschedule.endBeforeStartError';
  }
  if (new Date(buildIsoWithVnOffset(values.date, values.startTime)).getTime() <= now.getTime()) {
    return 'admin.bookings.reschedule.pastError';
  }
  if (
    values.date === current.date &&
    values.startTime === current.startTime &&
    values.endTime === current.endTime
  ) {
    return 'admin.bookings.reschedule.unchangedError';
  }
  return null;
}

export function buildReschedulePayload(values: RescheduleFormValues): AdminUpdateBookingInput {
  return {
    serviceStartAt: buildIsoWithVnOffset(values.date, values.startTime),
    serviceEndAt: buildIsoWithVnOffset(values.date, values.endTime),
    assignedCrewId: values.crewId || null,
  };
}
