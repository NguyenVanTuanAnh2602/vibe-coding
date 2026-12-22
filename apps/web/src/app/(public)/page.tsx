import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Film,
  HeartHandshake,
  PhoneCall,
  Search,
  Tv,
  Video,
} from 'lucide-react';
import { YoutubeTrailerSection } from '@/components/marketing/youtube-trailer-section';
import { getServerI18n } from '@/i18n/server';
import type { MessageKey } from '@/i18n';
import { serverApiGet } from '@/lib/api-client';
import { webEnv } from '@/lib/env';
import { fetchChannelTrailerVideos } from '@/lib/youtube';
import type { ServiceDto } from '@/features/services/types';
import { ServiceCard } from '@/features/services/components/service-card';

const EVENT_HIGHLIGHTS: readonly {
  type: 'WEDDING' | 'FUNERAL' | 'FESTIVAL' | 'CORPORATE';
  titleKey: MessageKey;
  descKey: MessageKey;
  icon: typeof Film;
  code: string;
}[] = [
  {
    type: 'WEDDING',
    titleKey: 'home.highlights.WEDDING.title',
    descKey: 'home.highlights.WEDDING.desc',
    icon: Film,
    code: '01',
  },
  {
    type: 'FUNERAL',
    titleKey: 'home.highlights.FUNERAL.title',
    descKey: 'home.highlights.FUNERAL.desc',
    icon: HeartHandshake,
    code: '02',
  },
  {
    type: 'FESTIVAL',
    titleKey: 'home.highlights.FESTIVAL.title',
    descKey: 'home.highlights.FESTIVAL.desc',
    icon: Video,
    code: '03',
  },
  {
    type: 'CORPORATE',
    titleKey: 'home.highlights.CORPORATE.title',
    descKey: 'home.highlights.CORPORATE.desc',
    icon: Tv,
    code: '04',
  },
];

export default async function HomePage() {
  const [{ t }, featuredServices, trailerVideos] = await Promise.all([
    getServerI18n(),
    serverApiGet<ServiceDto[]>('/services?limit=6').then((res) => res ?? []),
    fetchChannelTrailerVideos(4),
  ]);

  return (
    <div>
      {/* Cinema Graphite & Crimson Hero Section */}
      <section className="studio-hero-bg relative overflow-hidden border-b border-zinc-800 pb-24 pt-14 text-white sm:pb-28 sm:pt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h1 className="mt-5 text-3xl font-extrabold leading-[1.15] tracking-tight text-white sm:text-5xl">
                {t('home.heroTitle')}
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
                {t('home.heroDescription')}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href="/booking"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-all duration-200 hover:bg-red-700 sm:text-base"
                >
                  <CalendarDays className="h-5 w-5" aria-hidden="true" />
                  {t('home.ctaBookNow')}
                </Link>
                <Link
                  href="/services"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/90 px-6 text-sm font-semibold text-zinc-100 transition-all duration-200 hover:border-zinc-500 hover:bg-zinc-800 sm:text-base"
                >
                  {t('home.ctaViewServices')}
                  <ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />
                </Link>
                <Link
                  href="/booking/lookup"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/70 px-5 text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white"
                >
                  <Search className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                  {t('home.ctaLookup')}
                </Link>
              </div>
            </div>

            {/* Studio Editorial Spec Panel */}
            {/* <div className="lg:col-span-4">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-2xl shadow-black/50 backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-zinc-300">
                      {webEnv.NEXT_PUBLIC_STUDIO_NAME}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-red-400">05:00 – 23:00</span>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-red-400 ring-1 ring-red-500/30">
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{t('home.step1Title')}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                        {t('calendar.subtitle')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 ring-1 ring-zinc-700">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{t('home.step2Title')}</p>
                      <p className="mt-0.5 font-mono text-xs text-zinc-400">
                        {t('home.step2DescEventRange')} → {t('home.step2DescBlockedRange')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 ring-1 ring-zinc-700">
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{t('home.step3Title')}</p>
                      <p className="mt-0.5 font-mono text-xs text-red-400">
                        {webEnv.NEXT_PUBLIC_STUDIO_HOTLINE}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div> */}
          </div>
        </div>
      </section>

      {/* Overlapping 4 Event Specialties Bento Grid */}
      <section className="relative z-10 mx-auto -mt-12 max-w-6xl px-4 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EVENT_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.type}
                href={`/services?eventType=${item.type}`}
                className="studio-card-hover group relative overflow-hidden rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-md shadow-zinc-950/5"
              >
                <span className="absolute inset-x-0 top-0 h-1 bg-zinc-200 transition-colors duration-200 group-hover:bg-primary" />
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-white transition-colors duration-200 group-hover:bg-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-bold text-zinc-400 group-hover:text-primary">
                    {item.code}
                  </span>
                </div>
                <h2 className="mt-4 text-base font-bold text-zinc-950 transition-colors group-hover:text-primary">
                  {t(item.titleKey)}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{t(item.descKey)}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* YouTube Channel Trailer & Real Productions */}
      <YoutubeTrailerSection
        videos={trailerVideos}
        channelUrl={webEnv.NEXT_PUBLIC_YOUTUBE_CHANNEL_URL}
      />

      {/* Featured Services */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <span className="inline-block h-1 w-10 rounded-full bg-primary" aria-hidden="true" />
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
              {t('home.featuredTitle')}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">{t('home.featuredSubtitle')}</p>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 shadow-sm transition-colors hover:border-primary hover:text-primary"
          >
            {t('home.viewAllServices')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredServices.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredServices.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-600">
            {t('home.emptyFeaturedPrefix')}{' '}
            <Link href="/services" className="font-semibold text-primary underline">
              {t('home.emptyFeaturedLink')}
            </Link>
            .
          </div>
        )}
      </section>

      {/* 3-Step Booking Workflow */}
      <section className="border-y border-zinc-200 bg-zinc-200/50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block h-1 w-12 rounded-full bg-primary" aria-hidden="true" />
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
              {t('home.workflowTitle')}
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-primary ring-1 ring-red-200/80">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <span className="font-mono text-3xl font-extrabold text-zinc-200">01</span>
              </div>
              <h3 className="mt-5 text-base font-bold text-zinc-950">{t('home.step1Title')}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{t('home.step1Desc')}</p>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-primary ring-1 ring-red-200/80">
                  <Clock className="h-5 w-5" />
                </div>
                <span className="font-mono text-3xl font-extrabold text-zinc-200">02</span>
              </div>
              <h3 className="mt-5 text-base font-bold text-zinc-950">{t('home.step2Title')}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                {t('home.step2DescBefore')}{' '}
                <strong className="font-mono text-zinc-950">{t('home.step2DescEventRange')}</strong>
                {t('home.step2DescMiddle')}{' '}
                <strong className="font-mono text-primary">{t('home.step2DescBlockedRange')}</strong>{' '}
                {t('home.step2DescAfter')}
              </p>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-primary ring-1 ring-red-200/80">
                  <PhoneCall className="h-5 w-5" />
                </div>
                <span className="font-mono text-3xl font-extrabold text-zinc-200">03</span>
              </div>
              <h3 className="mt-5 text-base font-bold text-zinc-950">{t('home.step3Title')}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                {t('home.step3Desc', { hotline: webEnv.NEXT_PUBLIC_STUDIO_HOTLINE })}
              </p>
            </div>
          </div>

          <div className="mt-10 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-xs font-semibold text-zinc-700 shadow-sm sm:text-sm">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span>{t('home.commitment')}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
