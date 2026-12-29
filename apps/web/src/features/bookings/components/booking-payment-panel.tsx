'use client';

import { useState } from 'react';
import {
  PAYMENT_STATUS_TRANSITIONS,
  type AdminUpdateBookingPaymentInput,
} from '@media-booking/shared';
import { Button } from '@/components/ui/button';
import { useUpdateBookingPayment } from '@/features/admin/api';
import type { AdminBookingDto } from '@/features/bookings/types';
import { getPaymentSummary } from '@/features/bookings/utils/payment-summary';
import { useI18n } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';
import { formatVnd } from '@/lib/format';
import { PaymentStatusBadge } from './payment-status-badge';

export function BookingPaymentPanel({
  booking,
  onUpdated,
}: {
  booking: AdminBookingDto;
  onUpdated: (booking: AdminBookingDto) => void;
}) {
  const { locale, t } = useI18n();
  const paymentMutation = useUpdateBookingPayment();
  const [error, setError] = useState<string | null>(null);

  const { paymentStatus, depositAmountVnd } = booking;
  const { receivedVnd, remainingVnd } = getPaymentSummary(booking);
  const canMoveTo = (next: AdminUpdateBookingPaymentInput['paymentStatus']) =>
    PAYMENT_STATUS_TRANSITIONS[paymentStatus].includes(next);

  const record = async (next: AdminUpdateBookingPaymentInput['paymentStatus']) => {
    setError(null);
    try {
      onUpdated(
        await paymentMutation.mutateAsync({
          id: booking.id,
          payload: {
            paymentStatus: next,
            expectedPaymentStatus: paymentStatus,
            expectedUpdatedAt: booking.updatedAt,
          },
        }),
      );
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('admin.bookings.payment.saveError'));
    }
  };

  const amounts = [
    {
      label: t('admin.bookings.payment.depositLabel'),
      value:
        depositAmountVnd > 0
          ? formatVnd(depositAmountVnd, locale)
          : t('admin.bookings.payment.noDeposit'),
    },
    {
      label: t('admin.bookings.payment.receivedLabel'),
      value: formatVnd(receivedVnd, locale),
    },
    {
      label: t('admin.bookings.payment.remainingLabel'),
      value: formatVnd(remainingVnd, locale),
    },
  ];

  return (
    <section className="space-y-3 rounded-lg border border-zinc-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">{t('admin.bookings.payment.heading')}</h3>
        <PaymentStatusBadge status={paymentStatus} />
      </div>

      <dl className="grid gap-3 sm:grid-cols-3">
        {amounts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-2">
        {paymentStatus === 'UNPAID' && depositAmountVnd > 0 ? (
          <Button
            size="sm"
            disabled={paymentMutation.isPending}
            onClick={() => void record('DEPOSIT_PAID')}
          >
            {t('admin.bookings.payment.markDeposit')}
          </Button>
        ) : null}
        {canMoveTo('PAID') ? (
          <Button
            size="sm"
            variant={paymentStatus === 'UNPAID' && depositAmountVnd > 0 ? 'outline' : 'primary'}
            disabled={paymentMutation.isPending}
            onClick={() => void record('PAID')}
          >
            {t('admin.bookings.payment.markPaid')}
          </Button>
        ) : null}
        {paymentStatus === 'PAID' && depositAmountVnd > 0 ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={paymentMutation.isPending}
            onClick={() => void record('DEPOSIT_PAID')}
          >
            {t('admin.bookings.payment.revertToDeposit')}
          </Button>
        ) : null}
        {canMoveTo('UNPAID') ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={paymentMutation.isPending}
            onClick={() => void record('UNPAID')}
          >
            {t('admin.bookings.payment.revertToUnpaid')}
          </Button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </section>
  );
}
