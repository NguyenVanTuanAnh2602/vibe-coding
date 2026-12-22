'use client';

import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';
import { useI18n } from '@/i18n';

export default function NotFoundPage() {
  const { t } = useI18n();

  return (
    <main className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <div className="w-full rounded-2xl border border-zinc-200 bg-white p-8 shadow-md">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-950 text-primary shadow-md">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-zinc-950">
          {t('errors.notFoundTitle')}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">{t('errors.notFoundDescription')}</p>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-sm shadow-primary/25 transition-colors hover:bg-red-700"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('errors.backHome')}
        </Link>
      </div>
    </main>
  );
}
