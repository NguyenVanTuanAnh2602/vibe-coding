import type { Metadata } from 'next';
import { PageIntro } from '@/components/layout/page-intro';
import { ServicesCatalogClient } from '@/features/services/components/services-catalog-client';
import { getServerI18n } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t('services.metaTitle'),
    description: t('services.metaDescription'),
  };
}

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ eventType?: string }>;
}) {
  const [{ t }, sp] = await Promise.all([getServerI18n(), searchParams]);

  return (
    <div>
      <PageIntro title={t('services.pageTitle')}>
        <p>{t('services.pageSubtitle')}</p>
      </PageIntro>

      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
        <ServicesCatalogClient initialEventType={sp.eventType ?? ''} />
      </div>
    </div>
  );
}
