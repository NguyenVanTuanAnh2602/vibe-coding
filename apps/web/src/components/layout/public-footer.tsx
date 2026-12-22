'use client';

import Link from 'next/link';
import { ArrowUpRight, Camera, Clock, Phone, Youtube } from 'lucide-react';
import { useI18n } from '@/i18n';
import { webEnv } from '@/lib/env';

export function PublicFooter() {
  const { t } = useI18n();

  return (
    <footer className="mt-20 border-t-2 border-t-primary bg-zinc-950 text-zinc-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="flex items-center gap-2.5 font-bold text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-primary/30">
              <Camera className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base tracking-tight">{webEnv.NEXT_PUBLIC_STUDIO_NAME}</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
            {t('footer.description')}
          </p>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-200">
            {t('footer.quickLinks')}
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-zinc-400">
            <li>
              <Link
                href="/services"
                className="inline-flex items-center gap-1 transition-colors hover:text-white"
              >
                {t('footer.servicesAndPricing')}
              </Link>
            </li>
            <li>
              <Link
                href="/booking"
                className="inline-flex items-center gap-1 transition-colors hover:text-white"
              >
                {t('footer.calendarAndBooking')}
              </Link>
            </li>
            <li>
              <Link
                href="/booking/lookup"
                className="inline-flex items-center gap-1 transition-colors hover:text-white"
              >
                {t('footer.lookupStatus')}
              </Link>
            </li>
            <li>
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 text-zinc-300 transition-colors hover:text-primary"
              >
                {t('footer.adminLogin')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-200">
            {t('footer.supportAndHours')}
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-zinc-400">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-primary ring-1 ring-zinc-800">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="pt-0.5 text-zinc-200">
                {t('footer.cskhHotline', { hotline: webEnv.NEXT_PUBLIC_STUDIO_HOTLINE })}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-primary ring-1 ring-zinc-800">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="pt-0.5">{t('footer.workingHours')}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-primary ring-1 ring-zinc-800">
                <Youtube className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <a
                href={webEnv.NEXT_PUBLIC_YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 pt-0.5 text-zinc-200 transition-colors hover:text-primary"
              >
                {t('footer.youtubeChannel')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-zinc-800/90 py-5 text-center text-xs text-zinc-500">
        {t('footer.copyright', {
          year: new Date().getFullYear(),
          studioName: webEnv.NEXT_PUBLIC_STUDIO_NAME,
        })}
      </div>
    </footer>
  );
}
