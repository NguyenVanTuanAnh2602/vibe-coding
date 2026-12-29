import type { Metadata } from 'next';
import { PageIntro } from '@/components/layout/page-intro';
import { GuestBookingFlow } from '@/features/bookings/components/guest-booking-flow';
import { getServerI18n } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t('booking.metaTitle'),
    description: t('booking.metaDescription'),
  };
}

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ serviceId?: string; date?: string }>;
}) {
  const [{ t }, sp] = await Promise.all([getServerI18n(), searchParams]);

  return (
    <div>
      <PageIntro title={t('booking.pageTitle')}>
        <p>{t('booking.pageSubtitle')}</p>
      </PageIntro>

      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
        <GuestBookingFlow initialServiceId={sp.serviceId ?? ''} initialDate={sp.date ?? ''} />
      </div>
    </div>
  );
}
