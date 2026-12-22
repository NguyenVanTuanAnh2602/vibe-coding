import type { ApiErrorDetail, ApiErrorResponse, ApiSuccessResponse, PaginationMeta } from '@media-booking/shared';
import { getClientLocale } from '@/i18n/config';
import { translate } from '@/i18n/translator';
import { webEnv } from './env';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];
  readonly requestId?: string;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    details?: ApiErrorDetail[];
    requestId?: string;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

let inMemoryAccessToken: string | null = null;
let inflightRefresh: Promise<string | null> | null = null;
const authFailureListeners = new Set<() => void>();

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function onAuthSessionExpired(listener: () => void): () => void {
  authFailureListeners.add(listener);
  return () => {
    authFailureListeners.delete(listener);
  };
}

function notifySessionExpired(): void {
  inMemoryAccessToken = null;
  for (const listener of authFailureListeners) {
    listener();
  }
}

async function performSilentRefresh(): Promise<string | null> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  inflightRefresh = (async () => {
    try {
      const res = await fetch(`${webEnv.NEXT_PUBLIC_API_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });

      if (!res.ok) {
        notifySessionExpired();
        return null;
      }

      const json = (await res.json()) as ApiSuccessResponse<{ accessToken: string }>;
      const newToken = json.data?.accessToken ?? null;
      inMemoryAccessToken = newToken;
      return newToken;
    } catch {
      notifySessionExpired();
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

export interface ApiPaginatedPayload<T> {
  items: T[];
  pagination: PaginationMeta;
}

async function rawRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
  retryAfterRefresh = true,
): Promise<ApiSuccessResponse<T>> {
  const { method = 'GET', body, headers = {}, auth = false, idempotencyKey, signal } = options;

  const finalHeaders: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...headers,
  };

  if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }
  if (idempotencyKey) {
    finalHeaders['Idempotency-Key'] = idempotencyKey;
  }
  if (auth && inMemoryAccessToken) {
    finalHeaders.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(`${webEnv.NEXT_PUBLIC_API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch {
    throw new ApiClientError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: translate(getClientLocale(), 'errors.networkError'),
    });
  }

  if (response.status === 401 && auth && retryAfterRefresh && !path.startsWith('/auth/')) {
    const refreshedToken = await performSilentRefresh();
    if (refreshedToken) {
      return rawRequest<T>(path, options, false);
    }
  }

  let parsed: ApiSuccessResponse<T> | ApiErrorResponse | null = null;
  try {
    parsed = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;
  } catch {
    parsed = null;
  }

  if (!response.ok || !parsed || !parsed.success) {
    const errBody = parsed && !parsed.success ? parsed.error : undefined;
    throw new ApiClientError({
      status: response.status,
      code: errBody?.code ?? 'UNKNOWN_ERROR',
      message: errBody?.message ?? translate(getClientLocale(), 'errors.unknownError'),
      details: errBody?.details,
      requestId: parsed?.meta?.requestId,
    });
  }

  return parsed;
}

export async function apiRequest<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  const res = await rawRequest<T>(path, options);
  return res.data;
}

export async function apiPaginatedRequest<T>(
  path: string,
  options?: ApiRequestOptions,
): Promise<ApiPaginatedPayload<T>> {
  const res = await rawRequest<T[]>(path, options);
  return {
    items: res.data,
    pagination: res.meta.pagination ?? {
      page: 1,
      limit: res.data.length,
      total: res.data.length,
      totalPages: 1,
    },
  };
}

/**
 * Server-side read helper for Next.js Server Components (SEO & initial SSR).
 */
export async function serverApiGet<T>(path: string): Promise<T | null> {
  const baseUrl = process.env.INTERNAL_API_URL ?? webEnv.NEXT_PUBLIC_API_URL;
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      next: { revalidate: 30 },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiSuccessResponse<T>;
    return json.success ? json.data : null;
  } catch {
    return null;
  }
}

export { performSilentRefresh };
