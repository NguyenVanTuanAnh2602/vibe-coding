import { describe, expect, it } from 'vitest';
import {
  buildDayTimelineSegments,
  computeBlockedWindow,
  intervalsOverlap,
  summarizeDayStatus,
} from './sweep-line.engine';

const vn = (hhmm: string) => new Date(`2027-02-15T${hhmm}:00+07:00`);

describe('sweep-line.engine', () => {
  it('computes ±60m buffer around customer service window (08:00-10:00 -> 07:00-11:00)', () => {
    const result = computeBlockedWindow(vn('08:00'), vn('10:00'), 60, 60);
    expect(result.blockedStartAt.toISOString()).toBe(vn('07:00').toISOString());
    expect(result.blockedEndAt.toISOString()).toBe(vn('11:00').toISOString());
  });

  it('treats touching boundaries [07:00, 11:00) and [11:00, 15:00) as non-overlapping', () => {
    const a = { startAt: vn('07:00'), endAt: vn('11:00') };
    const b = { startAt: vn('11:00'), endAt: vn('15:00') };
    expect(intervalsOverlap(a, b)).toBe(false);
  });

  it('builds merged day timeline segments with studio blocks and crew bookings', () => {
    const segments = buildDayTimelineSegments(
      vn('05:00'),
      vn('23:00'),
      2,
      [{ startAt: vn('18:00'), endAt: vn('20:00') }],
      [
        { startAt: vn('07:00'), endAt: vn('11:00') },
        { startAt: vn('09:00'), endAt: vn('13:00') },
      ],
    );

    expect(segments).toEqual([
      {
        startAt: vn('05:00').toISOString(),
        endAt: vn('07:00').toISOString(),
        busyCrews: 0,
        remainingCrews: 2,
        isClosed: false,
        isFullyBooked: false,
      },
      {
        startAt: vn('07:00').toISOString(),
        endAt: vn('09:00').toISOString(),
        busyCrews: 1,
        remainingCrews: 1,
        isClosed: false,
        isFullyBooked: false,
      },
      {
        startAt: vn('09:00').toISOString(),
        endAt: vn('11:00').toISOString(),
        busyCrews: 2,
        remainingCrews: 0,
        isClosed: false,
        isFullyBooked: true,
      },
      {
        startAt: vn('11:00').toISOString(),
        endAt: vn('13:00').toISOString(),
        busyCrews: 1,
        remainingCrews: 1,
        isClosed: false,
        isFullyBooked: false,
      },
      {
        startAt: vn('13:00').toISOString(),
        endAt: vn('18:00').toISOString(),
        busyCrews: 0,
        remainingCrews: 2,
        isClosed: false,
        isFullyBooked: false,
      },
      {
        startAt: vn('18:00').toISOString(),
        endAt: vn('20:00').toISOString(),
        busyCrews: 2,
        remainingCrews: 0,
        isClosed: true,
        isFullyBooked: true,
      },
      {
        startAt: vn('20:00').toISOString(),
        endAt: vn('23:00').toISOString(),
        busyCrews: 0,
        remainingCrews: 2,
        isClosed: false,
        isFullyBooked: false,
      },
    ]);

    expect(summarizeDayStatus(true, 2, segments)).toBe('LIMITED');
    expect(summarizeDayStatus(false, 2, [])).toBe('CLOSED');
  });
});
