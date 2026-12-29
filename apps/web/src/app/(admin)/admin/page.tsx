'use client';

import Link from 'next/link';
import { PhoneCall } from 'lucide-react';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/states';
import { AdminPageHeader } from '@/components/layout/admin-page-header';
import { buttonClasses } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useAdminBookings, useAdminCrews } from '@/features/admin/api';
import { BookingStatusBadge } from '@/features/bookings/components/booking-status-badge';
import { useI18n } from '@/i18n';
import { cn, formatVnd, formatVnDateTimeRange } from '@/lib/format';

export default function AdminDashboardPage() {
  const { locale, t } = useI18n();
  const pendingQuery = useAdminBookings({ status: 'PENDING', limit: 10 });
  const confirmedQuery = useAdminBookings({ status: 'CONFIRMED', limit: 5 });
  const crewsQuery = useAdminCrews();

  const activeCrews = (crewsQuery.data ?? []).filter((c) => c.isActive).length;

  const pendingTotal = pendingQuery.data?.pagination.total;
  const stats = [
    { label: t('admin.dashboard.statPending'), value: pendingTotal, urgent: Boolean(pendingTotal) },
    {
      label: t('admin.dashboard.statConfirmed'),
      value: confirmedQuery.data?.pagination.total,
      urgent: false,
    },
    {
      label: t('admin.dashboard.statActiveCrews'),
      value: crewsQuery.data ? activeCrews : undefined,
      urgent: false,
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('admin.dashboard.title')}
        subtitle={t('admin.dashboard.subtitle')}
      />

      <dl className="grid divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex items-center justify-between gap-3 p-5 sm:flex-col-reverse sm:items-start sm:justify-end sm:gap-1"
          >
            <dt className="text-sm text-zinc-600">{stat.label}</dt>
            <dd
              className={cn(
                'font-mono text-4xl font-bold tracking-tight',
                stat.urgent && 'text-primary',
              )}
            >
              {stat.value ?? t('common.dash')}
            </dd>
          </div>
        ))}
      </dl>

      {/* Pending bookings queue */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-4">
          <div>
            <h2 className="text-lg font-bold">{t('admin.dashboard.pendingListTitle')}</h2>
            <p className="text-xs text-zinc-500">{t('admin.dashboard.pendingListSubtitle')}</p>
          </div>
          <Link
            href="/admin/bookings"
            className={buttonClasses({ variant: 'outline', size: 'sm' })}
          >
            {t('admin.dashboard.viewAllBookings')}
          </Link>
        </CardHeader>

        <CardContent className="pb-1 pt-1">
          {pendingQuery.isLoading ? (
            <TableSkeleton rows={4} />
          ) : pendingQuery.isError ? (
            <ErrorState
              message={pendingQuery.error.message}
              onRetry={() => void pendingQuery.refetch()}
            />
          ) : !pendingQuery.data || pendingQuery.data.items.length === 0 ? (
            <EmptyState
              title={t('admin.dashboard.emptyPendingTitle')}
              description={t('admin.dashboard.emptyPendingDesc')}
            />
          ) : (
            <div className="divide-y divide-zinc-200">
              {pendingQuery.data.items.map((bk) => (
                <div
                  key={bk.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold">{bk.bookingCode}</span>
                      <BookingStatusBadge status={bk.status} />
                      <span className="text-sm font-semibold text-zinc-900">{bk.contactName}</span>
                    </div>
                    <p className="text-sm text-zinc-600">
                      {t('admin.dashboard.eventMeta', {
                        serviceName: bk.service.name,
                        range: formatVnDateTimeRange(bk.serviceStartAt, bk.serviceEndAt),
                        price: formatVnd(bk.quotedPriceVnd, locale),
                      })}
                    </p>
                    <p className="line-clamp-1 text-sm text-zinc-600">
                      {t('admin.dashboard.addressPrefix', {
                        address: bk.eventLocationAddress,
                      })}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={`tel:${bk.contactPhone}`}
                      className={buttonClasses({ variant: 'outline', size: 'sm' })}
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span className="font-mono">{bk.contactPhone}</span>
                    </a>
                    <Link
                      href="/admin/bookings"
                      className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                    >
                      {t('admin.dashboard.handleAction')}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
