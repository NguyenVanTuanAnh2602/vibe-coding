import type { DayAvailabilityStatus } from '@media-booking/shared';

export interface CalendarDayOverview {
  date: string;
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  status: DayAvailabilityStatus;
  totalCrews: number;
  busySegmentCount: number;
}

export interface CalendarOverviewDto {
  from: string;
  to: string;
  totalCrews: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  days: CalendarDayOverview[];
}

export interface TimelineSegmentDto {
  startAt: string;
  endAt: string;
  busyCrews: number;
  remainingCrews: number;
  isClosed: boolean;
  isFullyBooked: boolean;
}

export interface DayTimelineDto {
  date: string;
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  totalCrews: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  status: DayAvailabilityStatus;
  segments: TimelineSegmentDto[];
}

export interface AvailabilityCheckDto {
  available: boolean;
  serviceStartAt: string;
  serviceEndAt: string;
  blockedStartAt: string;
  blockedEndAt: string;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  totalCrews: number;
  peakBusyCrews: number;
  remainingCrews: number;
  reasonCode?: string;
  reasonMessage?: string;
}
