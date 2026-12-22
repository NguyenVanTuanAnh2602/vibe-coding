'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, PhoneCall, Video } from 'lucide-react';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/states';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useAdminBookings, useAdminCrews } from '@/features/admin/api';
import { BookingStatusBadge } from '@/features/bookings/components/booking-status-badge';
import { useI18n } from '@/i18n';
import { formatVnDateTime, formatVnd } from '@/lib/format';

export default function AdminDashboardPage() {
  const { locale, t } = useI18n();
  const pendingQuery = useAdminBookings({ status: 'PENDING', limit: 10 });
  const confirmedQuery = useAdminBookings({ status: 'CONFIRMED', limit: 5 });
  const crewsQuery = useAdminCrews();

  const activeCrews = (crewsQuery.data ?? []).filter((c) => c.isActive).length;

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <span className="inline-block h-1 w-10 rounded-full bg-primary" aria-hidden="true" />
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-950">
          {t('admin.dashboard.title')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">{t('admin.dashboard.subtitle')}</p>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {t('admin.dashboard.statPending')}
              </p>
              <p className="mt-1.5 font-mono text-3xl font-extrabold text-amber-600">
                {pendingQuery.data?.pagination.total ?? t('common.dash')}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-600">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {t('admin.dashboard.statConfirmed')}
              </p>
              <p className="mt-1.5 font-mono text-3xl font-extrabold text-emerald-600">
                {confirmedQuery.data?.pagination.total ?? t('common.dash')}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-primary">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {t('admin.dashboard.statActiveCrews')}
              </p>
              <p className="mt-1.5 font-mono text-3xl font-extrabold text-primary">
                {crewsQuery.data ? activeCrews : t('common.dash')}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-primary ring-1 ring-red-200/70">
              <Video className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending bookings queue */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-zinc-950">
              {t('admin.dashboard.pendingListTitle')}
            </h2>
            <p className="text-xs text-zinc-500">{t('admin.dashboard.pendingListSubtitle')}</p>
          </div>
          <Link
            href="/admin/bookings"
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 transition-colors hover:border-primary hover:text-primary"
          >
            {t('admin.dashboard.viewAllBookings')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>

        <CardContent className="pt-4">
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
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-primary">
                        {bk.bookingCode}
                      </span>
                      <BookingStatusBadge status={bk.status} />
                      <span className="text-sm font-semibold text-zinc-900">{bk.contactName}</span>
                    </div>
                    <p className="text-xs text-zinc-600">
                      {t('admin.dashboard.eventMeta', {
                        serviceName: bk.service.name,
                        start: formatVnDateTime(bk.serviceStartAt),
                        end: formatVnDateTime(bk.serviceEndAt),
                        price: formatVnd(bk.quotedPriceVnd, locale),
                      })}
                    </p>
                    <p className="line-clamp-1 text-xs text-zinc-500">
                      {t('admin.dashboard.addressPrefix', { address: bk.eventLocationAddress })}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={`tel:${bk.contactPhone}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3 text-xs font-semibold text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-zinc-100"
                    >
                      <PhoneCall className="h-3.5 w-3.5 text-primary" />
                      <span className="font-mono">{bk.contactPhone}</span>
                    </a>
                    <Link
                      href="/admin/bookings"
                      className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-xs font-semibold text-white shadow-sm shadow-primary/20 transition-colors hover:bg-red-700"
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
