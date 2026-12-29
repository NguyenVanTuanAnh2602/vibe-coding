'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { buttonClasses } from '@/components/ui/button';
import { useI18n } from '@/i18n';

export default function NotFoundPage() {
  const { t } = useI18n();

  return (
    <main className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <div className="w-full">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950">
          {t('errors.notFoundTitle')}
        </h1>
        <p className="mt-3 text-zinc-600">{t('errors.notFoundDescription')}</p>
        <Link href="/" className={buttonClasses({ className: 'mt-6' })}>
          <ArrowLeft className="h-4 w-4" />
          {t('errors.backHome')}
        </Link>
      </div>
    </main>
  );
}
