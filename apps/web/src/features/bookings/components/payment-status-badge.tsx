'use client';

import type { PaymentStatus } from '@media-booking/shared';
import { Badge } from '@/components/ui/card';
import { useI18n, type MessageKey } from '@/i18n';

const PAYMENT_STATUS_CONFIG: Record<
  PaymentStatus,
  { labelKey: MessageKey; variant: 'warning' | 'success' | 'info' | 'muted' }
> = {
  UNPAID: { labelKey: 'paymentStatus.UNPAID', variant: 'muted' },
  DEPOSIT_PAID: { labelKey: 'paymentStatus.DEPOSIT_PAID', variant: 'warning' },
  PAID: { labelKey: 'paymentStatus.PAID', variant: 'success' },
  REFUNDED: { labelKey: 'paymentStatus.REFUNDED', variant: 'info' },
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { t } = useI18n();
  const cfg = PAYMENT_STATUS_CONFIG[status];
  return <Badge variant={cfg.variant}>{t(cfg.labelKey)}</Badge>;
}
