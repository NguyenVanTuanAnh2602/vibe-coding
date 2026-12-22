import { describe, expect, it } from 'vitest';
import { normalizeLocale } from './config';
import { MESSAGES_BY_LOCALE, createTranslator } from './translator';
import { translateValidationMessage } from './validation';
import { formatDurationMinutes, formatVnFullDateLabel } from '@/lib/format';
import { solarToLunar } from '@/features/availability/utils/lunar-calendar';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenKeys(value as Record<string, unknown>, fullKey));
    } else if (typeof value === 'string') {
      result[fullKey] = value;
    }
  }
  return result;
}

function extractPlaceholders(template: string): string[] {
  const matches = template.match(/\{\{(\w+)\}\}/g) ?? [];
  return [...new Set(matches)].sort();
}

describe('i18n dictionary integrity & translator', () => {
  it('keeps vi.json and en.json keys and placeholders 100% synchronized', () => {
    const viFlat = flattenKeys(MESSAGES_BY_LOCALE.vi as unknown as Record<string, unknown>);
    const enFlat = flattenKeys(MESSAGES_BY_LOCALE.en as unknown as Record<string, unknown>);

    const viKeys = Object.keys(viFlat).sort();
    const enKeys = Object.keys(enFlat).sort();

    expect(enKeys).toEqual(viKeys);

    for (const key of viKeys) {
      expect(viFlat[key]?.trim().length, `vi key "${key}" should be non-empty`).toBeGreaterThan(0);
      expect(enFlat[key]?.trim().length, `en key "${key}" should be non-empty`).toBeGreaterThan(0);
      expect(
        extractPlaceholders(enFlat[key] ?? ''),
        `placeholders mismatch for key "${key}"`,
      ).toEqual(extractPlaceholders(viFlat[key] ?? ''));
    }
  });

  it('interpolates placeholders and switches locales accurately', () => {
    const tVi = createTranslator('vi');
    const tEn = createTranslator('en');

    expect(tVi('calendar.monthYear', { month: 12, year: 2026 })).toBe('Tháng 12 / 2026');
    expect(tEn('calendar.monthYear', { month: 12, year: 2026 })).toBe('Month 12 / 2026');
    expect(tVi('bookingStatus.PENDING')).toBe('Chờ CSKH xác minh');
    expect(tEn('bookingStatus.PENDING')).toBe('Pending Support Verification');
  });

  it('normalizes locales safely', () => {
    expect(normalizeLocale('en-US')).toBe('en');
    expect(normalizeLocale('vi-VN')).toBe('vi');
    expect(normalizeLocale('fr')).toBe('vi');
    expect(normalizeLocale(undefined)).toBe('vi');
  });

  it('translates shared Zod validation messages to active locale', () => {
    const tEn = createTranslator('en');
    expect(translateValidationMessage(tEn, 'Email không hợp lệ')).toBe('Invalid email address');
    expect(translateValidationMessage(tEn, 'Vui lòng nhập mật khẩu')).toBe(
      'Please enter your password',
    );
  });

  it('formats duration, weekdays, and lunar dates in both vi and en', () => {
    expect(formatDurationMinutes(90, 'vi')).toBe('1 giờ 30 phút');
    expect(formatDurationMinutes(90, 'en')).toBe('1 hr 30 min');

    expect(formatVnFullDateLabel('2026-12-22', 'vi')).toBe('Thứ Ba, 22/12/2026');
    expect(formatVnFullDateLabel('2026-12-22', 'en')).toBe('Tuesday, 22/12/2026');

    const tetVi = solarToLunar(17, 2, 2026, 'vi');
    const tetEn = solarToLunar(17, 2, 2026, 'en');
    expect(tetVi.fullLabel).toContain('ÂL');
    expect(tetEn.fullLabel).toContain('Lunar day 1');
  });
});
