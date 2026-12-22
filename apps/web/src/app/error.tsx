'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();

  return (
    <main className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <div className="w-full rounded-2xl border border-zinc-200 bg-white p-8 shadow-md">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-primary ring-1 ring-red-200">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-zinc-950">
          {t('errors.globalTitle')}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">{t('errors.globalDescription')}</p>
        <Button className="mt-6" onClick={reset}>
          <RefreshCw className="h-4 w-4" />
          {t('common.retry')}
        </Button>
      </div>
    </main>
  );
}
