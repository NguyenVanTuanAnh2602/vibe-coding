import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.schema';

const VALID_BASE_ENV = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  REDIS_URL: 'redis://localhost:6379/0',
  JWT_ACCESS_SECRET: 'a_very_secure_jwt_access_secret_at_least_32_chars',
};

describe('env.schema (fail-fast validation)', () => {
  it('parses valid minimal environment variables with safe defaults', () => {
    const config = validateEnv(VALID_BASE_ENV);
    expect(config.API_PORT).toBe(4000);
    expect(config.BOOKING_DEFAULT_BUFFER_BEFORE_MINUTES).toBe(60);
    expect(config.BOOKING_DEFAULT_BUFFER_AFTER_MINUTES).toBe(60);
    expect(config.CORS_ORIGINS).toEqual(['http://localhost:3000']);
  });

  it('throws descriptive error when JWT_ACCESS_SECRET is too short', () => {
    expect(() =>
      validateEnv({
        ...VALID_BASE_ENV,
        JWT_ACCESS_SECRET: 'short',
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('throws descriptive error when DATABASE_URL is missing', () => {
    expect(() =>
      validateEnv({
        REDIS_URL: VALID_BASE_ENV.REDIS_URL,
        JWT_ACCESS_SECRET: VALID_BASE_ENV.JWT_ACCESS_SECRET,
      }),
    ).toThrow(/DATABASE_URL/);
  });

  const PRODUCTION_ENV = {
    ...VALID_BASE_ENV,
    NODE_ENV: 'production',
    MAIL_FROM_ADDRESS: 'no-reply@studio.vn',
    CSKH_NOTIFICATION_EMAIL: 'cskh@studio.vn',
  };

  it('accepts real values in production', () => {
    expect(validateEnv(PRODUCTION_ENV).NODE_ENV).toBe('production');
  });

  it.each([
    ['MAIL_FROM_ADDRESS', undefined],
    ['CSKH_NOTIFICATION_EMAIL', undefined],
    ['JWT_ACCESS_SECRET', 'dev_only_access_secret_change_me_to_at_least_32_characters_long'],
    ['DATABASE_URL', 'postgresql://u:mediabooking_dev_password@postgres:5432/db'],
  ])('refuses to start in production with the sample %s', (key, value) => {
    expect(() => validateEnv({ ...PRODUCTION_ENV, [key]: value })).toThrow(new RegExp(key));
  });
});
