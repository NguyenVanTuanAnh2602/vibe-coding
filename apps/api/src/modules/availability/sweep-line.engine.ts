import type { DayAvailabilityStatus } from '@media-booking/shared';
import { addMinutes } from '../../common/utils/time.util';

export interface TimeInterval {
  startAt: Date;
  endAt: Date;
}

export interface TimelineSegment {
  startAt: string;
  endAt: string;
  busyCrews: number;
  remainingCrews: number;
  isClosed: boolean;
  isFullyBooked: boolean;
}

export interface BlockedWindow {
  blockedStartAt: Date;
  blockedEndAt: Date;
}

export function computeBlockedWindow(
  serviceStartAt: Date,
  serviceEndAt: Date,
  bufferBeforeMinutes: number,
  bufferAfterMinutes: number,
): BlockedWindow {
  return {
    blockedStartAt: addMinutes(serviceStartAt, -bufferBeforeMinutes),
    blockedEndAt: addMinutes(serviceEndAt, bufferAfterMinutes),
  };
}

/**
 * Checks whether two half-open intervals [aStart, aEnd) and [bStart, bEnd) overlap.
 * Touching boundaries (e.g. [07:00, 11:00) and [11:00, 15:00)) do NOT overlap.
 */
export function intervalsOverlap(a: TimeInterval, b: TimeInterval): boolean {
  return a.startAt.getTime() < b.endAt.getTime() && a.endAt.getTime() > b.startAt.getTime();
}

/**
 * Sweep-Line algorithm computing the maximum number of concurrently active busy intervals
 * at any instant within the half-open window [window.startAt, window.endAt).
 */
export function computePeakConcurrency(
  window: TimeInterval,
  busyIntervals: readonly TimeInterval[],
): number {
  const winStart = window.startAt.getTime();
  const winEnd = window.endAt.getTime();
  if (winEnd <= winStart) return 0;

  const events: Array<{ time: number; delta: number }> = [];

  for (const interval of busyIntervals) {
    const start = Math.max(interval.startAt.getTime(), winStart);
    const end = Math.min(interval.endAt.getTime(), winEnd);
    if (end > start) {
      events.push({ time: start, delta: 1 });
      events.push({ time: end, delta: -1 });
    }
  }

  // Sort by time ascending; process endings (-1) before starts (+1) at identical timestamps
  events.sort((a, b) => (a.time !== b.time ? a.time - b.time : a.delta - b.delta));

  let active = 0;
  let peak = 0;
  for (const event of events) {
    active += event.delta;
    if (active > peak) {
      peak = active;
    }
  }

  return peak;
}

/**
 * Splits a day's operating window [dayOpenAt, dayCloseAt) into merged contiguous timeline segments
 * showing remaining crew capacity (with zero customer PII).
 */
export function buildDayTimelineSegments(
  dayOpenAt: Date,
  dayCloseAt: Date,
  totalCrews: number,
  studioBlocks: readonly TimeInterval[],
  busyIntervals: readonly TimeInterval[],
): TimelineSegment[] {
  const openMs = dayOpenAt.getTime();
  const closeMs = dayCloseAt.getTime();
  if (closeMs <= openMs) return [];

  const points = new Set<number>([openMs, closeMs]);

  const addClamped = (interval: TimeInterval) => {
    const start = Math.max(interval.startAt.getTime(), openMs);
    const end = Math.min(interval.endAt.getTime(), closeMs);
    if (end > start) {
      points.add(start);
      points.add(end);
    }
  };

  for (const block of studioBlocks) addClamped(block);
  for (const busy of busyIntervals) addClamped(busy);

  const sorted = [...points].sort((a, b) => a - b);
  const rawSegments: TimelineSegment[] = [];

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const segStart = sorted[i]!;
    const segEnd = sorted[i + 1]!;
    if (segEnd <= segStart) continue;

    const isClosed = studioBlocks.some(
      (b) => b.startAt.getTime() <= segStart && b.endAt.getTime() >= segEnd,
    );

    if (isClosed || totalCrews <= 0) {
      rawSegments.push({
        startAt: new Date(segStart).toISOString(),
        endAt: new Date(segEnd).toISOString(),
        busyCrews: totalCrews,
        remainingCrews: 0,
        isClosed: true,
        isFullyBooked: true,
      });
      continue;
    }

    let overlappingCount = 0;
    for (const busy of busyIntervals) {
      if (busy.startAt.getTime() <= segStart && busy.endAt.getTime() >= segEnd) {
        overlappingCount += 1;
      }
    }

    const busyCrews = Math.min(totalCrews, overlappingCount);
    const remainingCrews = Math.max(0, totalCrews - busyCrews);

    rawSegments.push({
      startAt: new Date(segStart).toISOString(),
      endAt: new Date(segEnd).toISOString(),
      busyCrews,
      remainingCrews,
      isClosed: false,
      isFullyBooked: remainingCrews === 0,
    });
  }

  // Merge adjacent segments with identical availability state
  const merged: TimelineSegment[] = [];
  for (const seg of rawSegments) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev.isClosed === seg.isClosed &&
      prev.busyCrews === seg.busyCrews &&
      prev.remainingCrews === seg.remainingCrews
    ) {
      prev.endAt = seg.endAt;
    } else {
      merged.push({ ...seg });
    }
  }

  return merged;
}

export function summarizeDayStatus(
  isOpen: boolean,
  totalCrews: number,
  segments: readonly TimelineSegment[],
): DayAvailabilityStatus {
  if (!isOpen || totalCrews <= 0 || segments.length === 0) {
    return 'CLOSED';
  }
  if (segments.every((s) => s.isClosed)) {
    return 'CLOSED';
  }
  if (segments.every((s) => s.remainingCrews === 0)) {
    return 'FULL';
  }
  if (segments.some((s) => s.busyCrews > 0 || s.isClosed)) {
    return 'LIMITED';
  }
  return 'AVAILABLE';
}
