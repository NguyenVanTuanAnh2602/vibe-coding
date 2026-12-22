/**
 * Vietnamese Lunar Calendar (Âm lịch Việt Nam, UTC+7)
 * Based on the astronomical algorithm by Ho Ngoc Duc.
 * Accurate across 1900 - 2100 including leap months (tháng nhuận).
 */

import { DEFAULT_LOCALE, type Locale } from '@/i18n/config';
import { createTranslator, type MessageKey } from '@/i18n/translator';

const PI = Math.PI;
const VN_TIMEZONE = 7;

const CAN_KEYS: readonly MessageKey[] = [
  'calendar.lunar.can.0',
  'calendar.lunar.can.1',
  'calendar.lunar.can.2',
  'calendar.lunar.can.3',
  'calendar.lunar.can.4',
  'calendar.lunar.can.5',
  'calendar.lunar.can.6',
  'calendar.lunar.can.7',
  'calendar.lunar.can.8',
  'calendar.lunar.can.9',
];

const CHI_KEYS: readonly MessageKey[] = [
  'calendar.lunar.chi.0',
  'calendar.lunar.chi.1',
  'calendar.lunar.chi.2',
  'calendar.lunar.chi.3',
  'calendar.lunar.chi.4',
  'calendar.lunar.chi.5',
  'calendar.lunar.chi.6',
  'calendar.lunar.chi.7',
  'calendar.lunar.chi.8',
  'calendar.lunar.chi.9',
  'calendar.lunar.chi.10',
  'calendar.lunar.chi.11',
];

export interface LunarDateInfo {
  day: number;
  month: number;
  year: number;
  isLeapMonth: boolean;
  isFirstDay: boolean;
  isFullMoon: boolean;
  /** Compact cell label: "1/11" on 1st day (or "1/4N" if leap), else "15" */
  shortLabel: string;
  /** Full readable Vietnamese lunar string: "Ngày 14 tháng 11 Âm lịch" */
  fullLabel: string;
  canChiDay: string;
  canChiYear: string;
}

function intPart(d: number): number {
  return Math.floor(d);
}

export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = intPart((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    intPart((153 * m + 2) / 5) +
    365 * y +
    intPart(y / 4) -
    intPart(y / 100) +
    intPart(y / 400) -
    32045;
  if (jd < 2299161) {
    jd = dd + intPart((153 * m + 2) / 5) + 365 * y + intPart(y / 4) - 32083;
  }
  return jd;
}

function getNewMoonDay(k: number, timeZone: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
  const JdNew = Jd1 + C1 - deltat;
  return intPart(JdNew + 0.5 + timeZone / 24);
}

function getSunLongitude(jdn: number, timeZone: number): number {
  const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - PI * 2 * intPart(L / (PI * 2));
  return intPart((L / PI) * 6);
}

function getLunarMonth11(yy: number, timeZone: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = intPart(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11: number, timeZone: number): number {
  const k = intPart((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i += 1;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

export function solarToLunar(
  dd: number,
  mm: number,
  yy: number,
  locale: Locale = DEFAULT_LOCALE,
): LunarDateInfo {
  const t = createTranslator(locale);
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = intPart((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, VN_TIMEZONE);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, VN_TIMEZONE);
  }

  let a11 = getLunarMonth11(yy, VN_TIMEZONE);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, VN_TIMEZONE);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, VN_TIMEZONE);
  }

  const lunarDay = dayNumber - monthStart + 1;
  const diff = intPart((monthStart - a11) / 29);
  let isLeapMonth = false;
  let lunarMonth = diff + 11;

  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, VN_TIMEZONE);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        isLeapMonth = true;
      }
    }
  }

  if (lunarMonth > 12) {
    lunarMonth -= 12;
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1;
  }

  const canDayKey = CAN_KEYS[(dayNumber + 9) % 10] ?? 'calendar.lunar.can.0';
  const chiDayKey = CHI_KEYS[(dayNumber + 1) % 12] ?? 'calendar.lunar.chi.0';
  const canYearKey = CAN_KEYS[(lunarYear + 6) % 10] ?? 'calendar.lunar.can.0';
  const chiYearKey = CHI_KEYS[(lunarYear + 8) % 12] ?? 'calendar.lunar.chi.0';

  const canChiDay = `${t(canDayKey)} ${t(chiDayKey)}`;
  const canChiYear = `${t(canYearKey)} ${t(chiYearKey)}`;
  const leapSuffix = isLeapMonth ? t('calendar.lunar.leapSuffix') : '';
  const shortLabel =
    lunarDay === 1 ? `${lunarDay}/${lunarMonth}${leapSuffix}` : `${lunarDay}`;
  const fullLabel = isLeapMonth
    ? t('calendar.lunar.fullLabelLeap', { day: lunarDay, month: lunarMonth, canChiYear })
    : t('calendar.lunar.fullLabel', { day: lunarDay, month: lunarMonth, canChiYear });

  return {
    day: lunarDay,
    month: lunarMonth,
    year: lunarYear,
    isLeapMonth,
    isFirstDay: lunarDay === 1,
    isFullMoon: lunarDay === 15,
    shortLabel,
    fullLabel,
    canChiDay,
    canChiYear,
  };
}

export function solarIsoDateToLunar(
  isoDate: string,
  locale: Locale = DEFAULT_LOCALE,
): LunarDateInfo {
  const [yy, mm, dd] = isoDate.split('-').map(Number);
  return solarToLunar(dd ?? 1, mm ?? 1, yy ?? 2026, locale);
}
