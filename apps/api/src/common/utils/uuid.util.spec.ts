import { describe, expect, it } from 'vitest';
import { generateBookingCode, generateUuidV7 } from './uuid.util';

const UUID_V7_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('uuid.util', () => {
  it('generates RFC 9562 compliant UUIDv7 strings', () => {
    const id = generateUuidV7();
    expect(id).toMatch(UUID_V7_REGEX);
  });

  it('produces lexicographically time-ordered UUIDv7 values across timestamps', () => {
    const earlier = generateUuidV7(1_700_000_000_000);
    const later = generateUuidV7(1_700_000_001_000);
    expect(earlier < later).toBe(true);
  });

  it('generates readable booking codes without ambiguous characters', () => {
    const code = generateBookingCode(new Date('2026-12-22T02:00:00.000Z'));
    expect(code).toMatch(/^BK-20261222-[2-9A-HJ-NP-Z]{4}$/);
  });
});
