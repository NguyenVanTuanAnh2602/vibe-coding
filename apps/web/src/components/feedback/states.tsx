'use client';

import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/card';

export function ErrorState({
  title,
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  const { t } = useI18n();
  const resolvedTitle = title ?? t('common.errorTitle');
  const resolvedMessage = message ?? t('common.errorMessage');

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-6 py-10 text-center"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-primary">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-3.5 text-base font-bold text-zinc-900">{resolvedTitle}</h3>
      <p className="mt-1 max-w-md text-sm text-zinc-600">{resolvedMessage}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" />
          {t('common.retry')}
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  const { t } = useI18n();
  const resolvedTitle = title ?? t('common.empty');
  const resolvedDescription = description ?? t('common.emptyDescription');

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white/80 px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-100 text-zinc-500">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-3.5 text-base font-bold text-zinc-900">{resolvedTitle}</h3>
      <p className="mt-1 max-w-md text-sm text-zinc-500">{resolvedDescription}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  const { t } = useI18n();
  return (
    <div
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label={t('common.loadingAria')}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-6 w-4/5" />
          <Skeleton className="h-14 w-full" />
          <div className="flex items-center justify-between pt-2">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  const { t } = useI18n();
  return (
    <div
      className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5"
      aria-busy="true"
      aria-label={t('common.loadingAria')}
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}
