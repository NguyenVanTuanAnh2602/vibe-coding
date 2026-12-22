import { randomBytes } from 'crypto';

/**
 * Generates an RFC 9562 compliant UUIDv7 (time-ordered, 48-bit Unix epoch ms + 74-bit randomness).
 * Prevents B-Tree index fragmentation in PostgreSQL while avoiding sequential ID enumeration.
 */
export function generateUuidV7(nowMs: number = Date.now()): string {
  const bytes = randomBytes(16);
  const timestamp = BigInt(nowMs);

  // 48-bit big-endian Unix timestamp in milliseconds
  bytes[0] = Number((timestamp >> 40n) & 0xffn);
  bytes[1] = Number((timestamp >> 32n) & 0xffn);
  bytes[2] = Number((timestamp >> 24n) & 0xffn);
  bytes[3] = Number((timestamp >> 16n) & 0xffn);
  bytes[4] = Number((timestamp >> 8n) & 0xffn);
  bytes[5] = Number(timestamp & 0xffn);

  // Version 7 (0111xxxx)
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
  // Variant RFC 4122/9562 (10xxxxxx)
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;

  const hex = bytes.toString('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

const BOOKING_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generates a human-friendly booking reference code: BK-YYYYMMDD-XXXX
 * Omits visually ambiguous characters (0, O, 1, I) for phone verification with CSKH.
 */
export function generateBookingCode(date: Date = new Date()): string {
  // Format date in Asia/Ho_Chi_Minh (UTC+7)
  const vnTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const yyyy = vnTime.getUTCFullYear();
  const mm = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(vnTime.getUTCDate()).padStart(2, '0');

  const rand = randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    const idx = (rand[i] ?? 0) % BOOKING_CODE_ALPHABET.length;
    suffix += BOOKING_CODE_ALPHABET[idx];
  }

  return `BK-${yyyy}${mm}${dd}-${suffix}`;
}
