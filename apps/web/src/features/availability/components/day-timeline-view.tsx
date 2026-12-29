'use client';

import { EmptyState, ErrorState } from '@/components/feedback/states';
import { Skeleton } from '@/components/ui/card';
import { useI18n } from '@/i18n';
import { cn, formatVnFullDateLabel, formatVnTime } from '@/lib/format';
import { useDayAvailability } from '../api';
import type { TimelineSegmentDto } from '../types';
import { solarIsoDateToLunar } from '../utils/lunar-calendar';

type SegmentState = 'open' | 'partial' | 'full' | 'closed';

function segmentState(seg: TimelineSegmentDto): SegmentState {
  if (seg.isClosed) return 'closed';
  if (seg.isFullyBooked) return 'full';
  return seg.busyCrews > 0 ? 'partial' : 'open';
}

const SEGMENT_FILL: Record<SegmentState, string> = {
  open: 'bg-emerald-500',
  partial: 'bg-amber-400',
  full: 'bg-red-600',
  closed: 'bg-zinc-300',
};

export function DayTimelineView({ date, serviceId }: { date: string; serviceId?: string }) {
  const { locale, t } = useI18n();
  const dayQuery = useDayAvailability(date, serviceId);
  const lunar = solarIsoDateToLunar(date, locale);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
      <h2 className="text-xl font-bold tracking-tight">{formatVnFullDateLabel(date, locale)}</h2>
      <p className="mt-1 text-sm text-zinc-600">
        {t('calendar.lunar.canChiDayLine', {
          fullLabel: lunar.fullLabel,
          canChiDay: lunar.canChiDay,
        })}
      </p>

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
          <div>
            <div
              className="flex justify-between font-mono text-xs text-zinc-600"
              aria-hidden="true"
            >
              <span>{dayQuery.data.openTime}</span>
              <span className="font-sans">
                {t('calendar.timeline.activeCrews', {
                  count: dayQuery.data.totalCrews,
                })}
              </span>
              <span>{dayQuery.data.closeTime}</span>
            </div>
            <div className="mt-1.5 flex h-9 gap-0.5 overflow-hidden rounded-md" aria-hidden="true">
              {dayQuery.data.segments.map((seg) => (
                <span
                  key={seg.startAt}
                  className={SEGMENT_FILL[segmentState(seg)]}
                  style={{
                    flexGrow: Date.parse(seg.endAt) - Date.parse(seg.startAt),
                    flexBasis: 0,
                  }}
                />
              ))}
            </div>
            <ul className="mt-3 divide-y divide-zinc-200 text-sm">
              {dayQuery.data.segments.map((seg) => {
                const state = segmentState(seg);
                const counts = {
                  remaining: seg.remainingCrews,
                  total: dayQuery.data.totalCrews,
                };
                return (
                  <li
                    key={seg.startAt}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5"
                  >
                    <span className="flex items-center gap-2.5 font-mono font-semibold">
                      <span
                        className={cn('h-3 w-3 rounded-sm', SEGMENT_FILL[state])}
                        aria-hidden="true"
                      />
                      {formatVnTime(seg.startAt)} – {formatVnTime(seg.endAt)}
                    </span>
                    <span className="text-zinc-700">
                      {state === 'closed'
                        ? t('calendar.timeline.closed')
                        : state === 'full'
                          ? t('calendar.timeline.fullyBooked')
                          : state === 'partial'
                            ? t('calendar.timeline.remainingCrews', counts)
                            : t('calendar.timeline.allCrewsAvailable', counts)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
