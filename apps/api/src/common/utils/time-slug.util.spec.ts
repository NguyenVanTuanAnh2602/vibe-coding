import { describe, expect, it } from 'vitest';
import {
  buildVnDateTime,
  enumerateDateRange,
  getAffectedVnDates,
  getVnDateString,
} from './time.util';
import { toVietnameseSlug } from './slug.util';

describe('time.util & slug.util', () => {
  it('handles Vietnam UTC+7 date boundaries and cross-midnight affected dates', () => {
    const start = new Date('2027-02-14T23:30:00+07:00');
    const end = new Date('2027-02-15T02:30:00+07:00');
    expect(getVnDateString(start)).toBe('2027-02-14');
    expect(getAffectedVnDates(start, end)).toEqual(['2027-02-14', '2027-02-15']);
    expect(buildVnDateTime('2027-02-15', '08:00').toISOString()).toBe('2027-02-15T01:00:00.000Z');
    expect(enumerateDateRange('2027-02-14', '2027-02-16')).toEqual([
      '2027-02-14',
      '2027-02-15',
      '2027-02-16',
    ]);
  });

  it('converts Vietnamese titles with diacritics into clean slugs', () => {
    expect(toVietnameseSlug('Đám hỷ & Cưới hỏi trọn gói!')).toBe('dam-hy-cuoi-hoi-tron-goi');
    expect(toVietnameseSlug('Quay phim Tang lễ trang nghiêm')).toBe(
      'quay-phim-tang-le-trang-nghiem',
    );
  });
});
