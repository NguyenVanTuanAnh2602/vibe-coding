'use client';

import Link from 'next/link';
import { useI18n, type MessageKey } from '@/i18n';
import { webEnv } from '@/lib/env';
import { cn } from '@/lib/format';

const FOOTER_LINKS: readonly { href: string; labelKey: MessageKey }[] = [
  { href: '/services', labelKey: 'footer.servicesAndPricing' },
  { href: '/booking', labelKey: 'footer.calendarAndBooking' },
  { href: '/booking/lookup', labelKey: 'footer.lookupStatus' },
  { href: '/admin', labelKey: 'footer.adminLogin' },
];

const linkClasses =
  'inline-flex min-h-9 items-center gap-1 text-zinc-300 transition-colors hover:text-white focus-visible:ring-white focus-visible:ring-offset-zinc-950';

export function PublicFooter() {
  const { t } = useI18n();

  return (
    <footer className="bg-zinc-950 text-sm text-zinc-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1.2fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <p className="font-display text-xl font-extrabold tracking-tight text-white">
            {webEnv.NEXT_PUBLIC_STUDIO_NAME}
          </p>
          <p className="mt-3 max-w-sm leading-relaxed">{t('footer.description')}</p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-white">{t('footer.quickLinks')}</h2>
          <ul className="mt-2">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClasses}>
                  {t(link.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-base font-semibold text-white">{t('footer.supportAndHours')}</h2>
          <a
            href={`tel:${webEnv.NEXT_PUBLIC_STUDIO_HOTLINE.replace(/\s+/g, '')}`}
            className="mt-3 block w-fit font-mono text-3xl font-bold tracking-tight text-white hover:underline focus-visible:ring-white focus-visible:ring-offset-zinc-950"
          >
            {webEnv.NEXT_PUBLIC_STUDIO_HOTLINE}
          </a>
          <p className="mt-2 leading-relaxed">{t('footer.workingHours')}</p>
          <a
            href={webEnv.NEXT_PUBLIC_YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(linkClasses, 'mt-2 underline underline-offset-4')}
          >
            {t('footer.youtubeChannel')}
          </a>
        </div>
      </div>

      <div className="border-t border-zinc-800">
        <p className="mx-auto max-w-6xl px-4 py-5 text-[13px] text-zinc-400 sm:px-6">
          {t('footer.copyright', {
            year: new Date().getFullYear(),
            studioName: webEnv.NEXT_PUBLIC_STUDIO_NAME,
          })}
        </p>
      </div>
    </footer>
  );
}
