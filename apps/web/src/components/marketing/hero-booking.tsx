'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { DayAvailabilityStatus } from '@media-booking/shared';
import { buttonClasses } from '@/components/ui/button';
import { useCalendarAvailability } from '@/features/availability/api';
import { STATUS_DOT, STATUS_LABEL_KEY } from '@/features/availability/status';
import { solarIsoDateToLunar } from '@/features/availability/utils/lunar-calendar';
import { useI18n, type MessageKey } from '@/i18n';
import { cn, formatVnFullDateLabel } from '@/lib/format';
import { webEnv } from '@/lib/env';

const DAYS_SHOWN = 7;

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function weekdayIndex(isoDate: string): number {
  return new Date(`${isoDate}T00:00:00Z`).getUTCDay();
}

/** Home hero: a tear-off calendar leaf that customers turn by picking one of the next 7 days. */
export function HeroBooking({ today }: { today: string }) {
  const { locale, t } = useI18n();
  const days = useMemo(
    () => Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(today, i + 1)),
    [today],
  );
  const [selected, setSelected] = useState(() => addDays(today, 1));
  const availability = useCalendarAvailability(addDays(today, 1), addDays(today, DAYS_SHOWN));

  const statusOf = (date: string): DayAvailabilityStatus | undefined =>
    availability.data?.days.find((d) => d.date === date)?.status;

  const [year = '', month = '', day = ''] = selected.split('-');
  const lunar = solarIsoDateToLunar(selected, locale);
  const isSunday = weekdayIndex(selected) === 0;
  const status = statusOf(selected);

  return (
    <section className="bg-hero text-hero-foreground">
      <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_340px] lg:py-20">
        <div>
          <h1 className="max-w-2xl text-[2.25rem] font-bold leading-[1.12] tracking-tight sm:text-6xl sm:leading-[1.08]">
            {t('home.hero.title')}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-hero-muted sm:text-lg">
            {t('home.hero.description', { studioName: webEnv.NEXT_PUBLIC_STUDIO_NAME })}
          </p>
        </div>

        {/* The leaf */}
        <div className="relative mx-auto w-full max-w-[300px] lg:row-span-2 lg:max-w-none">
          <div
            className="absolute inset-x-2 -bottom-2 top-4 rounded-md bg-zinc-400"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-1 -bottom-1 top-4 rounded-md bg-zinc-200"
            aria-hidden="true"
          />
          <div
            className="relative overflow-hidden rounded-md bg-white text-zinc-950"
            aria-live="polite"
          >
            <p className="bg-primary px-5 py-3 text-center text-sm font-semibold text-white">
              {t('home.hero.monthYear', { month: Number(month), year })}
            </p>
            <div key={selected} className="leaf-turn px-5 pb-5 pt-8 text-center lg:pt-10">
              <p
                className={cn(
                  'leaf-numeral text-[9.5rem] lg:text-[13rem]',
                  isSunday ? 'text-primary' : 'text-zinc-950',
                )}
              >
                {Number(day)}
              </p>
              <p
                className={cn(
                  'mt-6 font-display text-xl font-bold lg:mt-8',
                  isSunday && 'text-primary',
                )}
              >
                {t(`calendar.weekdaysFull.${weekdayIndex(selected)}` as MessageKey)}
              </p>
              <div className="mt-4 flex items-center justify-center gap-4 border-t border-zinc-300 pt-4 text-left">
                <span
                  className={cn(
                    'leaf-numeral text-5xl',
                    (lunar.isFirstDay || lunar.isFullMoon) && 'text-primary',
                  )}
                >
                  {lunar.day}
                </span>
                <span className="text-[13px] leading-snug text-zinc-600">
                  <span className="block font-semibold text-zinc-950">
                    {t(lunar.isLeapMonth ? 'home.hero.lunarLeapMonth' : 'home.hero.lunarMonth', {
                      month: lunar.month,
                    })}
                  </span>
                  <span className="block">
                    {t('home.hero.lunarYear', { year: lunar.canChiYear })}
                  </span>
                  <span className="block">{t('home.hero.lunarDay', { day: lunar.canChiDay })}</span>
                </span>
              </div>
            </div>
            <p className="flex min-h-11 items-center justify-center gap-2 bg-zinc-100 px-5 text-sm font-medium">
              {status ? (
                <>
                  <span
                    className={cn('h-2 w-2 rounded-full', STATUS_DOT[status])}
                    aria-hidden="true"
                  />
                  {t(STATUS_LABEL_KEY[status])}
                </>
              ) : null}
            </p>
          </div>
        </div>

        {/* Day picker */}
        <div>
          <div className="flex max-w-xl items-baseline justify-between gap-4">
            <p className="text-sm font-medium text-hero-muted">{t('home.hero.pickDay')}</p>
            <Link
              href="/booking"
              className="text-sm font-medium text-hero-foreground underline decoration-hero-muted underline-offset-4 hover:decoration-hero-foreground"
            >
              {t('home.hero.fullCalendar')}
            </Link>
          </div>
          <div className="mt-3 grid max-w-xl grid-cols-7 gap-1 sm:gap-2">
            {days.map((date) => {
              const dow = weekdayIndex(date);
              const dayStatus = statusOf(date);
              const isSelected = date === selected;
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelected(date)}
                  aria-pressed={isSelected}
                  aria-label={
                    formatVnFullDateLabel(date, locale) +
                    (dayStatus ? `, ${t(STATUS_LABEL_KEY[dayStatus])}` : '')
                  }
                  className={cn(
                    'flex cursor-pointer flex-col items-center gap-1 rounded-lg py-2.5 transition-colors focus-visible:ring-hero-foreground focus-visible:ring-offset-hero',
                    isSelected
                      ? 'bg-hero-selected text-hero-selected-foreground'
                      : 'bg-hero-chip hover:bg-hero-chip-hover',
                  )}
                >
                  <span className={cn('text-xs', isSelected ? 'opacity-80' : 'text-hero-muted')}>
                    {t(`calendar.weekdaysShort.${(dow + 6) % 7}` as MessageKey)}
                  </span>
                  <span className="font-mono text-lg font-bold leading-none sm:text-xl">
                    {Number(date.slice(8))}
                  </span>
                  <span
                    className={cn(
                      'mt-0.5 h-1.5 w-1.5 rounded-full',
                      dayStatus ? STATUS_DOT[dayStatus] : 'bg-transparent',
                    )}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/booking?date=${selected}`}
              className={buttonClasses({
                size: 'lg',
                className: 'focus-visible:ring-hero-foreground focus-visible:ring-offset-hero',
              })}
            >
              {t('home.hero.bookDay', { date: `${day}/${month}` })}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/services"
              className="inline-flex h-12 items-center justify-center rounded-lg border border-hero-muted/60 px-6 text-base font-semibold text-hero-foreground transition-colors hover:border-hero-foreground"
            >
              {t('home.ctaViewServices')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
