'use client';

import type { BookingStatus } from '@media-booking/shared';
import { Badge } from '@/components/ui/card';
import { useI18n, type MessageKey } from '@/i18n';

export const BOOKING_STATUS_CONFIG: Record<
  BookingStatus,
  {
    labelKey: MessageKey;
    variant: 'warning' | 'success' | 'info' | 'danger' | 'muted';
  }
> = {
  PENDING: { labelKey: 'bookingStatus.PENDING', variant: 'warning' },
  CONFIRMED: { labelKey: 'bookingStatus.CONFIRMED', variant: 'success' },
  IN_PROGRESS: { labelKey: 'bookingStatus.IN_PROGRESS', variant: 'info' },
  COMPLETED: { labelKey: 'bookingStatus.COMPLETED', variant: 'muted' },
  CANCELLED: { labelKey: 'bookingStatus.CANCELLED', variant: 'danger' },
  REJECTED: { labelKey: 'bookingStatus.REJECTED', variant: 'danger' },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { t } = useI18n();
  const cfg = BOOKING_STATUS_CONFIG[status];
  if (!cfg) {
    return <Badge variant="muted">{status}</Badge>;
  }
  return <Badge variant={cfg.variant}>{t(cfg.labelKey)}</Badge>;
}
