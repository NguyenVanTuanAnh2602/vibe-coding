import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { HeroBooking } from '@/components/marketing/hero-booking';
import { YoutubeTrailerSection } from '@/components/marketing/youtube-trailer-section';
import { buttonClasses } from '@/components/ui/button';
import { BufferBar } from '@/features/availability/components/buffer-bar';
import { ServiceCard } from '@/features/services/components/service-card';
import type { ServiceDto } from '@/features/services/types';
import { getServerI18n } from '@/i18n/server';
import { serverApiGet } from '@/lib/api-client';
import { webEnv } from '@/lib/env';
import { getTodayVnDateString } from '@/lib/format';
import { fetchChannelTrailerVideos } from '@/lib/youtube';

const EVENT_HIGHLIGHTS = ['WEDDING', 'FUNERAL', 'FESTIVAL', 'CORPORATE'] as const;

export default async function HomePage() {
  const [{ t }, featuredServices, trailerVideos] = await Promise.all([
    getServerI18n(),
    serverApiGet<ServiceDto[]>('/services?limit=6').then((res) => res ?? []),
    fetchChannelTrailerVideos(4),
  ]);

  return (
    <div>
      <HeroBooking today={getTodayVnDateString()} />

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
          {t('home.highlightsTitle')}
        </h2>
        <div className="mt-8 grid border-t border-zinc-950 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4">
          {EVENT_HIGHLIGHTS.map((type) => (
            <Link
              key={type}
              href={`/services?eventType=${type}`}
              className="group flex flex-col border-b border-zinc-300 py-6 lg:border-b-0"
            >
              <h3 className="flex items-center justify-between gap-2 font-display text-lg font-bold group-hover:text-primary">
                {t(`home.highlights.${type}.title`)}
                <ArrowRight
                  className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-zinc-600">
                {t(`home.highlights.${type}.desc`)}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <YoutubeTrailerSection
        videos={trailerVideos}
        channelUrl={webEnv.NEXT_PUBLIC_YOUTUBE_CHANNEL_URL}
      />

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
              {t('home.featuredTitle')}
            </h2>
            <p className="mt-2 max-w-xl text-zinc-600">{t('home.featuredSubtitle')}</p>
          </div>
          <Link href="/services" className={buttonClasses({ variant: 'outline' })}>
            {t('home.viewAllServices')}
          </Link>
        </div>

        {featuredServices.length > 0 ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredServices.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-2xl bg-zinc-100 p-10 text-center text-zinc-600">
            {t('home.emptyFeaturedPrefix')}{' '}
            <Link href="/services" className="font-semibold text-primary underline">
              {t('home.emptyFeaturedLink')}
            </Link>
            .
          </p>
        )}
      </section>

      <section className="border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
            {t('home.workflowTitle')}
          </h2>

          <ol className="mt-8 grid gap-10 md:grid-cols-3 md:gap-8">
            <li>
              <h3 className="font-display text-lg font-bold">{t('home.step1Title')}</h3>
              <p className="mt-2 leading-relaxed text-zinc-600">{t('home.step1Desc')}</p>
            </li>
            <li>
              <h3 className="font-display text-lg font-bold">{t('home.step2Title')}</h3>
              <p className="mt-2 leading-relaxed text-zinc-600">
                {t('home.step2DescBefore')}{' '}
                <strong className="font-semibold text-zinc-950">
                  {t('home.step2DescEventRange')}
                </strong>
                {t('home.step2DescMiddle')}{' '}
                <strong className="font-semibold text-zinc-950">
                  {t('home.step2DescBlockedRange')}
                </strong>{' '}
                {t('home.step2DescAfter')}
              </p>
              <div className="mt-5">
                <BufferBar startTime="08:00" endTime="10:00" bufferBefore={60} bufferAfter={60} />
              </div>
            </li>
            <li>
              <h3 className="font-display text-lg font-bold">{t('home.step3Title')}</h3>
              <p className="mt-2 leading-relaxed text-zinc-600">
                {t('home.step3Desc', {
                  hotline: webEnv.NEXT_PUBLIC_STUDIO_HOTLINE,
                })}
              </p>
            </li>
          </ol>

          <div className="mt-12 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-zinc-200 pt-8">
            <Link href="/booking" className={buttonClasses({ size: 'lg' })}>
              {t('header.bookNow')}
            </Link>
            <p className="text-zinc-600">{t('home.commitment')}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
