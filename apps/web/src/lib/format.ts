import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { DEFAULT_LOCALE, type Locale } from '@/i18n/config';
import { createTranslator, type MessageKey } from '@/i18n/translator';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatVnd(amount: number, locale: Locale = DEFAULT_LOCALE): string {
  const numberLocale = locale === 'en' ? 'en-US' : 'vi-VN';
  return `${new Intl.NumberFormat(numberLocale).format(amount)} ₫`;
}

export function formatDurationMinutes(minutes: number, locale: Locale = DEFAULT_LOCALE): string {
  const t = createTranslator(locale);
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return t('format.durationMinutes', { mins });
  if (mins === 0) return t('format.durationHours', { hours });
  return t('format.durationHoursMinutes', { hours, mins });
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export function toVnDateParts(input: string | Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dayOfWeek: number;
} {
  const d = typeof input === 'string' ? new Date(input) : input;
  const vn = new Date(d.getTime() + VN_OFFSET_MS);
  return {
    year: vn.getUTCFullYear(),
    month: vn.getUTCMonth() + 1,
    day: vn.getUTCDate(),
    hour: vn.getUTCHours(),
    minute: vn.getUTCMinutes(),
    dayOfWeek: vn.getUTCDay(),
  };
}

export function formatVnTime(input: string | Date): string {
  const p = toVnDateParts(input);
  return `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
}

export function formatVnDate(input: string | Date): string {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, d] = input.split('-');
    return `${d}/${m}/${y}`;
  }
  const p = toVnDateParts(input);
  return `${String(p.day).padStart(2, '0')}/${String(p.month).padStart(2, '0')}/${p.year}`;
}

export function formatVnDateTime(input: string | Date): string {
  return `${formatVnTime(input)} • ${formatVnDate(input)}`;
}

/** "08:00 – 10:00, 30/12/2026", or both dates when the range crosses midnight. */
export function formatVnDateTimeRange(start: string | Date, end: string | Date): string {
  if (formatVnDate(start) === formatVnDate(end)) {
    return `${formatVnTime(start)} – ${formatVnTime(end)}, ${formatVnDate(start)}`;
  }
  return `${formatVnDateTime(start)} → ${formatVnDateTime(end)}`;
}

const WEEKDAY_KEYS: readonly MessageKey[] = [
  'calendar.weekdaysFull.0',
  'calendar.weekdaysFull.1',
  'calendar.weekdaysFull.2',
  'calendar.weekdaysFull.3',
  'calendar.weekdaysFull.4',
  'calendar.weekdaysFull.5',
  'calendar.weekdaysFull.6',
];

export function formatVnFullDateLabel(dateStr: string, locale: Locale = DEFAULT_LOCALE): string {
  const t = createTranslator(locale);
  const [yStr, mStr, dStr] = dateStr.split('-');
  const dt = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr)));
  const key = WEEKDAY_KEYS[dt.getUTCDay()];
  const wd = key ? t(key) : '';
  return `${wd}, ${dStr}/${mStr}/${yStr}`;
}

export function getTodayVnDateString(): string {
  const p = toVnDateParts(new Date());
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}
