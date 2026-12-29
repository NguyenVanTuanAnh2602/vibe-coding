'use client';

import { RefreshCw } from 'lucide-react';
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
      <div className="w-full">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950">
          {t('errors.globalTitle')}
        </h1>
        <p className="mt-3 text-zinc-600">{t('errors.globalDescription')}</p>
        <Button className="mt-6" onClick={reset}>
          <RefreshCw className="h-4 w-4" />
          {t('common.retry')}
        </Button>
      </div>
    </main>
  );
}
