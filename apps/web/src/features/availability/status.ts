import type { DayAvailabilityStatus } from '@media-booking/shared';
import type { MessageKey } from '@/i18n';

export const STATUS_DOT: Record<DayAvailabilityStatus, string> = {
  AVAILABLE: 'bg-emerald-500',
  LIMITED: 'bg-amber-500',
  FULL: 'bg-red-600',
  CLOSED: 'bg-zinc-400',
};

export const STATUS_LABEL_KEY: Record<DayAvailabilityStatus, MessageKey> = {
  AVAILABLE: 'calendar.status.AVAILABLE',
  LIMITED: 'calendar.status.LIMITED',
  FULL: 'calendar.status.FULL',
  CLOSED: 'calendar.status.CLOSED',
};
