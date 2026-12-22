'use client';

import { Calendar, Clock, Users } from 'lucide-react';
import { EmptyState, ErrorState } from '@/components/feedback/states';
import { Badge, Skeleton } from '@/components/ui/card';
import { useI18n } from '@/i18n';
import { cn, formatVnFullDateLabel, formatVnTime } from '@/lib/format';
import { useDayAvailability } from '../api';
import { solarIsoDateToLunar } from '../utils/lunar-calendar';

export function DayTimelineView({
  date,
  serviceId,
}: {
  date: string;
  serviceId?: string;
}) {
  const { locale, t } = useI18n();
  const dayQuery = useDayAvailability(date, serviceId);
  const lunar = solarIsoDateToLunar(date, locale);

  return (
    <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-950 sm:text-base">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-primary">
              <Calendar className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>{formatVnFullDateLabel(date, locale)}</span>
          </div>
          <p className="mt-1.5 text-xs font-semibold text-primary">
            {t('calendar.lunar.canChiDayLine', {
              fullLabel: lunar.fullLabel,
              canChiDay: lunar.canChiDay,
            })}
          </p>
        </div>

        {dayQuery.data ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="muted">
              <Clock className="h-3 w-3 text-primary" />
              <span className="font-mono">
                {dayQuery.data.openTime} – {dayQuery.data.closeTime}
              </span>
            </Badge>
            <Badge variant="info">
              <Users className="h-3 w-3" />
              {t('calendar.timeline.activeCrews', { count: dayQuery.data.totalCrews })}
            </Badge>
          </div>
        ) : null}
      </div>

      <div className="mt-4">
        {dayQuery.isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : dayQuery.isError ? (
          <ErrorState
            title={t('calendar.timeline.loadDayError')}
            message={dayQuery.error.message}
            onRetry={() => void dayQuery.refetch()}
          />
        ) : !dayQuery.data || !dayQuery.data.isOpen ? (
          <EmptyState
            title={t('calendar.timeline.studioClosedTitle')}
            description={t('calendar.timeline.studioClosedDesc')}
          />
        ) : dayQuery.data.segments.length === 0 ? (
          <EmptyState
            title={t('calendar.timeline.noSlotsTitle')}
            description={t('calendar.timeline.noSlotsDesc')}
          />
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-zinc-500">
              {t('calendar.timeline.intro', {
                bufferMinutes: dayQuery.data.bufferBeforeMinutes,
              })}
            </p>
            <div className="space-y-2">
              {dayQuery.data.segments.map((seg, idx) => {
                const startLabel = formatVnTime(seg.startAt);
                const endLabel = formatVnTime(seg.endAt);
                const variant = seg.isClosed
                  ? 'muted'
                  : seg.isFullyBooked
                    ? 'danger'
                    : seg.busyCrews > 0
                      ? 'warning'
                      : 'success';

                const text = seg.isClosed
                  ? t('calendar.timeline.closed')
                  : seg.isFullyBooked
                    ? t('calendar.timeline.fullyBooked')
                    : seg.busyCrews > 0
                      ? t('calendar.timeline.remainingCrews', {
                          remaining: seg.remainingCrews,
                          total: dayQuery.data.totalCrews,
                        })
                      : t('calendar.timeline.allCrewsAvailable', {
                          remaining: seg.remainingCrews,
                          total: dayQuery.data.totalCrews,
                        });

                return (
                  <div
                    key={`${seg.startAt}-${idx}`}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-2 rounded-xl border border-l-4 px-4 py-3 text-sm transition-colors',
                      seg.isFullyBooked || seg.isClosed
                        ? 'border-zinc-200 border-l-primary bg-red-50/40'
                        : seg.busyCrews > 0
                          ? 'border-zinc-200 border-l-amber-500 bg-amber-50/35'
                          : 'border-zinc-200 border-l-emerald-500 bg-zinc-50/70',
                    )}
                  >
                    <span className="font-mono text-sm font-bold text-zinc-900">
                      {startLabel} – {endLabel}
                    </span>
                    <Badge variant={variant}>{text}</Badge>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
