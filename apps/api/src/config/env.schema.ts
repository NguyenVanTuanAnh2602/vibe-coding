import { z } from 'zod';

const booleanFromEnv = z
  .union([z.boolean(), z.string()])
  .transform((val) => {
    if (typeof val === 'boolean') return val;
    return ['true', '1', 'yes'].includes(val.toLowerCase().trim());
  });

const baseEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_TIMEZONE: z.string().min(1).default('Asia/Ho_Chi_Minh'),

  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z.string().min(1).default('api/v1'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((val) =>
      val
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  // Reverse proxies in front of the API. 0 = clients connect directly, X-Forwarded-For is ignored
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  SWAGGER_ENABLED: booleanFromEnv.default(true),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),

  DATABASE_URL: z.string().url('DATABASE_URL must be a valid PostgreSQL connection URL'),
  REDIS_URL: z.string().url('REDIS_URL must be a valid Redis connection URL'),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters long'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(900),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(14),
  COOKIE_DOMAIN: z.string().optional().default(''),
  COOKIE_SECURE: booleanFromEnv.default(false),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().min(5).max(1440).default(30),

  BOOKING_DEFAULT_BUFFER_BEFORE_MINUTES: z.coerce.number().int().min(0).max(360).default(60),
  BOOKING_DEFAULT_BUFFER_AFTER_MINUTES: z.coerce.number().int().min(0).max(360).default(60),
  BOOKING_MIN_DURATION_MINUTES: z.coerce.number().int().min(30).max(1440).default(60),
  BOOKING_MAX_DURATION_MINUTES: z.coerce.number().int().min(60).max(1440).default(960),
  GUEST_BOOKING_RATE_LIMIT_TTL_SECONDS: z.coerce.number().int().min(10).max(86400).default(300),
  GUEST_BOOKING_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1000).default(5),

  SMTP_HOST: z.string().min(1).default('localhost'),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),
  SMTP_SECURE: booleanFromEnv.default(false),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  MAIL_FROM_NAME: z.string().min(1).default('Hồng Ân Media'),
  MAIL_FROM_ADDRESS: z.string().email().default('no-reply@mediabooking.local'),
  CSKH_NOTIFICATION_EMAIL: z.string().email().default('cskh@mediabooking.local'),

  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
});

/** Sample values that are fine on a developer machine but must never reach real customers. */
export const envSchema = baseEnvSchema.superRefine((env, ctx) => {
  if (env.NODE_ENV !== 'production') return;

  const reject = (key: keyof typeof env, message: string): void =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message });

  for (const key of ['MAIL_FROM_ADDRESS', 'CSKH_NOTIFICATION_EMAIL'] as const) {
    if (env[key].toLowerCase().endsWith('.local')) {
      reject(key, 'is still the sample address; set a real email before going live');
    }
  }
  if (/change_me|^dev_only/i.test(env.JWT_ACCESS_SECRET)) {
    reject('JWT_ACCESS_SECRET', 'is still the sample secret; generate one with: openssl rand -hex 32');
  }
  if (env.DATABASE_URL.includes('mediabooking_dev_password')) {
    reject('DATABASE_URL', 'still uses the sample database password; set your own POSTGRES_PASSWORD');
  }
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(rawEnv: Record<string, unknown>): EnvConfig {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'ENV'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration (fail-fast):\n${formatted}`);
  }
  return result.data;
}
