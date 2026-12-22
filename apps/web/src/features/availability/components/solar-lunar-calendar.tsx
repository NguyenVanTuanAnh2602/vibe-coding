'use client';

import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DayAvailabilityStatus } from '@media-booking/shared';
import { ErrorState } from '@/components/feedback/states';
import { Skeleton } from '@/components/ui/card';
import { useI18n, type MessageKey } from '@/i18n';
import { cn, getTodayVnDateString } from '@/lib/format';
import { useCalendarAvailability } from '../api';
import { solarToLunar } from '../utils/lunar-calendar';

const WEEKDAY_HEADER_KEYS: readonly MessageKey[] = [
  'calendar.weekdaysShort.0',
  'calendar.weekdaysShort.1',
  'calendar.weekdaysShort.2',
  'calendar.weekdaysShort.3',
  'calendar.weekdaysShort.4',
  'calendar.weekdaysShort.5',
  'calendar.weekdaysShort.6',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getMonthRange(year: number, month: number): { from: string; to: string; daysInMonth: number } {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    from: `${year}-${pad2(month)}-01`,
    to: `${year}-${pad2(month)}-${pad2(daysInMonth)}`,
    daysInMonth,
  };
}

const STATUS_DOT: Record<DayAvailabilityStatus, string> = {
  AVAILABLE: 'bg-emerald-500',
  LIMITED: 'bg-amber-500',
  FULL: 'bg-red-600',
  CLOSED: 'bg-zinc-400',
};

const STATUS_LABEL_KEY: Record<DayAvailabilityStatus, MessageKey> = {
  AVAILABLE: 'calendar.status.AVAILABLE',
  LIMITED: 'calendar.status.LIMITED',
  FULL: 'calendar.status.FULL',
  CLOSED: 'calendar.status.CLOSED',
};

export function SolarLunarCalendar({
  year,
  month,
  selectedDate,
  serviceId,
  disablePast = true,
  onMonthChange,
  onSelectDate,
}: {
  year: number;
  month: number;
  selectedDate: string;
  serviceId?: string;
  disablePast?: boolean;
  onMonthChange: (nextYear: number, nextMonth: number) => void;
  onSelectDate: (isoDate: string) => void;
}) {
  const { locale, t } = useI18n();
  const todayStr = getTodayVnDateString();
  const { from, to, daysInMonth } = useMemo(() => getMonthRange(year, month), [year, month]);

  const calendarQuery = useCalendarAvailability(from, to, serviceId);

  const statusMap = useMemo(() => {
    const map = new Map<string, DayAvailabilityStatus>();
    for (const day of calendarQuery.data?.days ?? []) {
      map.set(day.date, day.status);
    }
    return map;
  }, [calendarQuery.data]);

  // Leading empty cells for Monday-first Vietnam calendar
  const firstDayUtc = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const leadingBlanks = (firstDayUtc + 6) % 7;

  const goPrevMonth = () => {
    if (month === 1) onMonthChange(year - 1, 12);
    else onMonthChange(year, month - 1);
  };

  const goNextMonth = () => {
    if (month === 12) onMonthChange(year + 1, 1);
    else onMonthChange(year, month + 1);
  };

  const goToday = () => {
    const [ty, tm] = todayStr.split('-').map(Number);
    if (ty && tm) {
      onMonthChange(ty, tm);
      onSelectDate(todayStr);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950 px-5 py-4 text-white">
        <div>
          <h3 className="text-base font-bold tracking-tight text-white sm:text-lg">
            {t('calendar.monthYear', { month, year })}
          </h3>
          <p className="text-xs text-zinc-400">{t('calendar.subtitle')}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goToday}
            className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-100 transition-colors hover:border-primary hover:bg-primary hover:text-white"
          >
            {t('calendar.today')}
          </button>
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label={t('calendar.prevMonth')}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 transition-colors hover:border-zinc-500 hover:bg-zinc-800 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label={t('calendar.nextMonth')}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 transition-colors hover:border-zinc-500 hover:bg-zinc-800 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {calendarQuery.isError ? (
          <ErrorState
            title={t('calendar.loadMonthError')}
            message={calendarQuery.error.message}
            onRetry={() => void calendarQuery.refetch()}
          />
        ) : (
          <>
            <div className="grid grid-cols-7 gap-1 pb-2.5 text-center text-xs font-bold uppercase tracking-wider text-zinc-500">
              {WEEKDAY_HEADER_KEYS.map((wdKey, idx) => (
                <div key={wdKey} className={idx >= 5 ? 'text-primary' : undefined}>
                  {t(wdKey)}
                </div>
              ))}
            </div>

            {calendarQuery.isLoading ? (
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: 35 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-xl" />
                ))}
              </div>
            ) : (
              <div
                className="grid grid-cols-7 gap-1.5"
                role="grid"
                aria-label={t('calendar.gridAriaLabel')}
              >
                {Array.from({ length: leadingBlanks }).map((_, i) => (
                  <div key={`blank-${i}`} aria-hidden="true" />
                ))}

                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const isoDate = `${year}-${pad2(month)}-${pad2(dayNum)}`;
                  const lunar = solarToLunar(dayNum, month, year, locale);
                  const status = statusMap.get(isoDate) ?? 'AVAILABLE';
                  const isPast = disablePast && isoDate < todayStr;
                  const isToday = isoDate === todayStr;
                  const isSelected = isoDate === selectedDate;
                  const isSpecialLunar = lunar.isFirstDay || lunar.isFullMoon;

                  return (
                    <button
                      key={isoDate}
                      type="button"
                      disabled={isPast}
                      onClick={() => onSelectDate(isoDate)}
                      aria-pressed={isSelected}
                      aria-label={t('calendar.dayAriaLabel', {
                        day: dayNum,
                        month,
                        year,
                        lunarFullLabel: lunar.fullLabel,
                        status: t(STATUS_LABEL_KEY[status]),
                      })}
                      className={cn(
                        'relative flex min-h-[58px] cursor-pointer flex-col items-center justify-between rounded-xl border p-1.5 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-[66px]',
                        isSelected
                          ? 'border-primary bg-primary text-white shadow-md shadow-primary/30'
                          : 'border-zinc-200/90 bg-zinc-50/50 text-zinc-900 hover:border-primary/50 hover:bg-red-50/40',
                        isToday && !isSelected && 'border-primary/80 bg-white ring-1 ring-primary/30',
                        isPast &&
                          'cursor-not-allowed bg-zinc-100/60 opacity-40 hover:border-zinc-200 hover:bg-zinc-100/60',
                      )}
                    >
                      <span className="text-sm font-bold leading-none">{dayNum}</span>

                      <span
                        className={cn(
                          'text-[10px] leading-none font-semibold',
                          isSelected
                            ? 'text-red-100'
                            : isSpecialLunar
                              ? 'text-primary'
                              : 'text-zinc-500',
                        )}
                      >
                        {lunar.shortLabel}
                      </span>

                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          isSelected ? 'bg-white' : STATUS_DOT[status],
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            {/* Legend */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-zinc-200 pt-3.5 text-xs text-zinc-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />{' '}
                {t('calendar.status.AVAILABLE')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> {t('calendar.status.LIMITED')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-red-600" /> {t('calendar.status.FULL')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-zinc-400" /> {t('calendar.status.CLOSED')}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
