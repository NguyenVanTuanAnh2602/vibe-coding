import { describe, expect, it } from 'vitest';
import { solarIsoDateToLunar, solarToLunar } from './lunar-calendar';

describe('lunar-calendar (Vietnamese UTC+7)', () => {
  it('calculates Tet Nguyen Dan 2025, 2026 and 2027 accurately', () => {
    // Tet At Ty 2025: 29/01/2025 -> 1/1/2025 AL
    const tet2025 = solarToLunar(29, 1, 2025);
    expect(tet2025.day).toBe(1);
    expect(tet2025.month).toBe(1);
    expect(tet2025.year).toBe(2025);
    expect(tet2025.isFirstDay).toBe(true);
    expect(tet2025.canChiYear).toBe('Ất Tỵ');

    // Tet Binh Ngo 2026: 17/02/2026 -> 1/1/2026 AL
    const tet2026 = solarIsoDateToLunar('2026-02-17');
    expect(tet2026.day).toBe(1);
    expect(tet2026.month).toBe(1);
    expect(tet2026.year).toBe(2026);
    expect(tet2026.canChiYear).toBe('Bính Ngọ');
    expect(tet2026.shortLabel).toBe('1/1');

    // Tet Dinh Mui 2027: 06/02/2027 -> 1/1/2027 AL
    const tet2027 = solarIsoDateToLunar('2027-02-06');
    expect(tet2027.day).toBe(1);
    expect(tet2027.month).toBe(1);
    expect(tet2027.year).toBe(2027);
    expect(tet2027.canChiYear).toBe('Đinh Mùi');
  });

  it('highlights Full Moon (Ram 15) and detects 2025 leap 6th month', () => {
    // Ram Thang Gieng 2026: 03/03/2026 -> 15/1/2026 AL
    const ram = solarIsoDateToLunar('2026-03-03');
    expect(ram.day).toBe(15);
    expect(ram.month).toBe(1);
    expect(ram.isFullMoon).toBe(true);

    // 2025 has leap month 6 (starting 25/07/2025)
    const leap = solarIsoDateToLunar('2025-07-25');
    expect(leap.day).toBe(1);
    expect(leap.month).toBe(6);
    expect(leap.isLeapMonth).toBe(true);
    expect(leap.shortLabel).toBe('1/6N');
  });
});
