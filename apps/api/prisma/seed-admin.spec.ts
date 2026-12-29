import { describe, expect, it } from 'vitest';
import { readSeedAdmin } from './seed-admin';

const EMAIL = 'chu@studio.vn';

describe('readSeedAdmin', () => {
  it('refuses to run without a password', () => {
    expect(() => readSeedAdmin({ SEED_ADMIN_EMAIL: EMAIL })).toThrow(/SEED_ADMIN_PASSWORD/);
    expect(() => readSeedAdmin({ SEED_ADMIN_EMAIL: EMAIL, SEED_ADMIN_PASSWORD: '' })).toThrow(
      /SEED_ADMIN_PASSWORD/,
    );
  });

  it('refuses to run without an email', () => {
    expect(() => readSeedAdmin({ SEED_ADMIN_PASSWORD: 'Mot-Chuoi-Rieng-77' })).toThrow(
      /SEED_ADMIN_EMAIL/,
    );
  });

  it.each(['Ngan1', 'khongcochuhoa77', 'Admin-Rat-Dai-2026'])('rejects weak password %s', (pw) => {
    expect(() => readSeedAdmin({ SEED_ADMIN_EMAIL: EMAIL, SEED_ADMIN_PASSWORD: pw })).toThrow(
      /SEED_ADMIN_PASSWORD/,
    );
  });

  it('accepts a strong password and leaves the phone empty when not given', () => {
    expect(
      readSeedAdmin({
        SEED_ADMIN_EMAIL: ' Chu@Studio.vn ',
        SEED_ADMIN_PASSWORD: 'Mot-Chuoi-Rieng-77',
        SEED_ADMIN_PHONE: '',
      }),
    ).toEqual({
      email: EMAIL,
      password: 'Mot-Chuoi-Rieng-77',
      fullName: 'Quản trị viên',
      phone: null,
    });
  });
});
