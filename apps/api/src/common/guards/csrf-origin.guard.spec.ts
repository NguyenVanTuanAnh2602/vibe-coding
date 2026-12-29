import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { AppConfigService } from '../../config/config.module';
import { CsrfOriginGuard } from './csrf-origin.guard';

const guard = new CsrfOriginGuard({
  get: () => ['http://localhost:3000'],
} as unknown as AppConfigService);

const check = (headers: Record<string, string>) =>
  guard.canActivate({
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
  } as unknown as ExecutionContext);

describe('CsrfOriginGuard', () => {
  it('accepts listed origins and the site the API itself is served from', () => {
    expect(check({ host: 'localhost:4000', origin: 'http://localhost:3000' })).toBe(true);
    expect(check({ host: 'abc.trycloudflare.com', origin: 'https://abc.trycloudflare.com' })).toBe(
      true,
    );
    expect(check({ host: 'abc.example', referer: 'https://abc.example/admin' })).toBe(true);
  });

  it.each<Record<string, string>>([
    { host: 'abc.trycloudflare.com', origin: 'https://evil.trycloudflare.com' },
    { host: 'abc.example', origin: 'https://abc.example.evil.com' },
    { host: 'abc.example', origin: 'null' },
    { host: 'abc.example', referer: 'not a url' },
  ])('rejects %o', (headers) => {
    expect(() => check(headers)).toThrow();
  });
});
