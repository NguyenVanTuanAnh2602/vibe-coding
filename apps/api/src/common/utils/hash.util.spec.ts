import { describe, expect, it } from 'vitest';
import { generateOpaqueToken, hashPassword, sha256Hex, verifyPassword } from './hash.util';

describe('hash.util', () => {
  it('hashes and verifies password with Argon2id', async () => {
    const hash = await hashPassword('StrongPass@123');
    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(verifyPassword(hash, 'StrongPass@123')).resolves.toBe(true);
    await expect(verifyPassword(hash, 'WrongPass@123')).resolves.toBe(false);
  });

  it('produces deterministic 64-char sha256 hex digest and unique opaque tokens', () => {
    const digest1 = sha256Hex('sample-token');
    const digest2 = sha256Hex('sample-token');
    expect(digest1).toBe(digest2);
    expect(digest1).toHaveLength(64);

    const t1 = generateOpaqueToken();
    const t2 = generateOpaqueToken();
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(32);
  });
});
