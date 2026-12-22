import type { Metadata } from 'next';
import { BookingLookupClient } from '@/features/bookings/components/booking-lookup-client';
import { getServerI18n } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t('lookup.metaTitle'),
    description: t('lookup.metaDescription'),
  };
}

export default async function BookingLookupPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; phone?: string }>;
}) {
  const [{ t }, sp] = await Promise.all([getServerI18n(), searchParams]);

  return (
    <div>
      <section className="studio-banner-bg border-b border-zinc-800 pb-14 pt-10 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <span className="inline-block h-1 w-10 rounded-full bg-primary" aria-hidden="true" />
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
            {t('lookup.title')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-300 sm:text-base">
            {t('lookup.subtitlePrefix')}{' '}
            <span className="font-mono font-semibold text-red-300">
              {t('lookup.subtitleExample')}
            </span>
            {t('lookup.subtitleSuffix')}
          </p>
        </div>
      </section>

      <div className="mx-auto -mt-7 max-w-5xl px-4 pb-10 sm:px-6">
        <BookingLookupClient initialCode={sp.code ?? ''} initialPhone={sp.phone ?? ''} />
      </div>
    </div>
  );
}
