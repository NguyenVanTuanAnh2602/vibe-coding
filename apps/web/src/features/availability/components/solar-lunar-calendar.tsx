'use client';

import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DayAvailabilityStatus } from '@media-booking/shared';
import { ErrorState } from '@/components/feedback/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/card';
import { useI18n, type MessageKey } from '@/i18n';
import { cn, getTodayVnDateString } from '@/lib/format';
import { useCalendarAvailability } from '../api';
import { STATUS_DOT, STATUS_LABEL_KEY } from '../status';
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

function getMonthRange(
  year: number,
  month: number,
): { from: string; to: string; daysInMonth: number } {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    from: `${year}-${pad2(month)}-01`,
    to: `${year}-${pad2(month)}-${pad2(daysInMonth)}`,
    daysInMonth,
  };
}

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
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <h2 className="whitespace-nowrap text-lg font-bold tracking-tight sm:text-2xl">
          {t('calendar.monthYear', { month, year })}
        </h2>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" className="h-10" onClick={goToday}>
            {t('calendar.today')}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={goPrevMonth}
            aria-label={t('calendar.prevMonth')}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={goNextMonth}
            aria-label={t('calendar.nextMonth')}
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>
      <p className="px-4 text-sm text-zinc-600 sm:px-5">{t('calendar.subtitle')}</p>

      <div className="p-3 sm:p-5">
        {calendarQuery.isError ? (
          <ErrorState
            title={t('calendar.loadMonthError')}
            message={calendarQuery.error.message}
            onRetry={() => void calendarQuery.refetch()}
          />
        ) : (
          <>
            <div className="grid grid-cols-7 gap-1 pb-2 text-[13px] font-medium text-zinc-600 sm:gap-1.5">
              {WEEKDAY_HEADER_KEYS.map((wdKey, idx) => (
                <div key={wdKey} className={cn('px-1.5 sm:px-2', idx === 6 && 'text-primary')}>
                  {t(wdKey)}
                </div>
              ))}
            </div>

            {calendarQuery.isLoading ? (
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {Array.from({ length: 35 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full sm:h-[74px]" />
                ))}
              </div>
            ) : (
              <div
                className="grid grid-cols-7 gap-1 sm:gap-1.5"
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
                  const isSunday = (leadingBlanks + idx) % 7 === 6;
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
                        'flex h-16 cursor-pointer flex-col justify-between rounded-lg border p-1.5 text-left transition-colors duration-150 sm:h-[74px] sm:p-2',
                        isSelected
                          ? 'border-zinc-950 bg-zinc-950 text-white'
                          : 'border-zinc-200 bg-white text-zinc-950 hover:border-zinc-950',
                        isToday && !isSelected && 'border-zinc-950',
                        isPast &&
                          'cursor-not-allowed border-transparent bg-transparent opacity-45 hover:border-transparent',
                        !isSelected && !isPast && status === 'CLOSED' && 'bg-zinc-100',
                      )}
                    >
                      <span
                        className={cn(
                          'font-mono text-lg font-bold leading-none sm:text-xl',
                          isSunday && !isSelected && 'text-primary',
                        )}
                      >
                        {dayNum}
                      </span>

                      <span className="flex items-center justify-between gap-1">
                        <span
                          className={cn(
                            'h-2 w-2 shrink-0 rounded-full',
                            isPast ? 'bg-transparent' : STATUS_DOT[status],
                          )}
                          aria-hidden="true"
                        />
                        <span
                          className={cn(
                            'text-xs leading-none',
                            isSelected
                              ? 'text-zinc-300'
                              : isSpecialLunar
                                ? 'font-semibold text-primary'
                                : 'text-zinc-600',
                          )}
                        >
                          {lunar.shortLabel}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Legend */}
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-zinc-600">
              {(['AVAILABLE', 'LIMITED', 'FULL', 'CLOSED'] as const).map((st) => (
                <li key={st} className="inline-flex items-center gap-1.5">
                  <span className={cn('h-2 w-2 rounded-full', STATUS_DOT[st])} aria-hidden="true" />
                  {t(STATUS_LABEL_KEY[st])}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
