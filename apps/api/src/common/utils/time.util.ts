const VN_OFFSET_MINUTES = 7 * 60;
const VN_OFFSET_MS = VN_OFFSET_MINUTES * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Converts a UTC Date into YYYY-MM-DD in Asia/Ho_Chi_Minh (fixed UTC+7, no DST).
 */
export function getVnDateString(date: Date): string {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses a YYYY-MM-DD date + HH:mm time in Asia/Ho_Chi_Minh into a UTC Date.
 */
export function buildVnDateTime(dateStr: string, hhmm: string): Date {
  const [yStr, mStr, dStr] = dateStr.split('-');
  const [hStr, minStr] = hhmm.split(':');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const hour = Number(hStr);
  const minute = Number(minStr);
  const utcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0) - VN_OFFSET_MS;
  return new Date(utcMs);
}

/**
 * Returns dayOfWeek (0=Sunday .. 6=Saturday) for a YYYY-MM-DD date in Vietnam timezone.
 */
export function getVnDayOfWeek(dateStr: string): number {
  const [yStr, mStr, dStr] = dateStr.split('-');
  return new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr))).getUTCDay();
}

/**
 * Enumerates inclusive YYYY-MM-DD strings from `fromDate` to `toDate`.
 */
export function enumerateDateRange(fromDate: string, toDate: string): string[] {
  const start = buildVnDateTime(fromDate, '00:00');
  const end = buildVnDateTime(toDate, '00:00');
  const dates: string[] = [];
  for (let ms = start.getTime(); ms <= end.getTime(); ms += DAY_MS) {
    dates.push(getVnDateString(new Date(ms)));
  }
  return dates;
}

/**
 * Returns all Vietnam calendar dates (YYYY-MM-DD) touched by a half-open [start, end) interval.
 * Used to acquire deterministic PostgreSQL advisory locks across midnight boundaries.
 */
export function getAffectedVnDates(start: Date, end: Date): string[] {
  const startDate = getVnDateString(start);
  const adjustedEnd = new Date(Math.max(start.getTime(), end.getTime() - 1));
  const endDate = getVnDateString(adjustedEnd);
  return enumerateDateRange(startDate, endDate);
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

export function diffMinutes(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / (60 * 1000));
}

export function formatVnTimeHHmm(date: Date): string {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const h = String(vn.getUTCHours()).padStart(2, '0');
  const m = String(vn.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatVnDateTimeDisplay(date: Date): string {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const dd = String(vn.getUTCDate()).padStart(2, '0');
  const mm = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = vn.getUTCFullYear();
  const hh = String(vn.getUTCHours()).padStart(2, '0');
  const min = String(vn.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${min} ngày ${dd}/${mm}/${yyyy}`;
}
