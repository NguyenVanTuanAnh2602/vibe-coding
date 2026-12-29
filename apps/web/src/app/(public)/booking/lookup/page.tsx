import type { Metadata } from 'next';
import { PageIntro } from '@/components/layout/page-intro';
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
      <PageIntro title={t('lookup.title')}>
        <p>
          {t('lookup.subtitlePrefix')}{' '}
          <span className="whitespace-nowrap font-mono font-semibold text-zinc-950">
            {t('lookup.subtitleExample')}
          </span>
          {t('lookup.subtitleSuffix')}
        </p>
      </PageIntro>

      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
        <BookingLookupClient initialCode={sp.code ?? ''} initialPhone={sp.phone ?? ''} />
      </div>
    </div>
  );
}
