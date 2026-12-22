'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { CalendarDays, Camera, Menu, Phone, Search, ShieldCheck, X } from 'lucide-react';
import { useI18n, type MessageKey } from '@/i18n';
import { webEnv } from '@/lib/env';
import { cn } from '@/lib/format';
import { LanguageSwitcher } from './language-switcher';

const NAV_ITEMS: readonly { href: string; labelKey: MessageKey }[] = [
  { href: '/', labelKey: 'header.nav.home' },
  { href: '/services', labelKey: 'header.nav.services' },
  { href: '/booking', labelKey: 'header.nav.booking' },
  { href: '/booking/lookup', labelKey: 'header.nav.lookup' },
];

export function PublicHeader() {
  const pathname = usePathname();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-t-2 border-t-primary border-b border-zinc-800/90 bg-zinc-950/95 text-zinc-100 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 font-bold tracking-tight text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-primary/30 transition-transform duration-200 group-hover:scale-105">
            <Camera className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-sm leading-tight sm:text-base">
            {webEnv.NEXT_PUBLIC_STUDIO_NAME}
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label={t('header.navAria')}>
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : item.href === '/booking'
                  ? pathname === '/booking'
                  : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-zinc-800/90 text-white after:absolute after:bottom-0 after:left-3 after:right-3 after:h-0.5 after:rounded-full after:bg-primary'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-white',
                )}
              >
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <LanguageSwitcher tone="dark" />
          <a
            href={`tel:${webEnv.NEXT_PUBLIC_STUDIO_HOTLINE.replace(/\s+/g, '')}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-3 text-xs font-semibold text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
          >
            <Phone className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span className="font-mono">{webEnv.NEXT_PUBLIC_STUDIO_HOTLINE}</span>
          </a>
          <Link
            href="/booking"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-md shadow-primary/25 transition-all hover:bg-red-700"
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            {t('header.bookNow')}
          </Link>
          <Link
            href="/admin"
            title={t('header.adminPortal')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-600 hover:bg-zinc-900 hover:text-white"
            aria-label={t('header.adminPortalAria')}
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-100 md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? t('header.closeMenu') : t('header.openMenu')}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-zinc-800 bg-zinc-950 px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label={t('header.mobileNavAria')}>
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : item.href === '/booking'
                    ? pathname === '/booking'
                    : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'border-l-2 border-primary bg-zinc-900 text-white'
                      : 'text-zinc-300 hover:bg-zinc-900 hover:text-white',
                  )}
                >
                  {t(item.labelKey)}
                </Link>
              );
            })}
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-400 hover:bg-zinc-900 hover:text-white"
            >
              <ShieldCheck className="h-4 w-4 text-primary" />
              {t('header.adminPortal')}
            </Link>
          </nav>
          <div className="mt-3 flex flex-col gap-2.5 border-t border-zinc-800 pt-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-medium text-zinc-400">{t('language.label')}</span>
              <LanguageSwitcher tone="dark" />
            </div>
            <a
              href={`tel:${webEnv.NEXT_PUBLIC_STUDIO_HOTLINE.replace(/\s+/g, '')}`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 text-sm font-medium text-zinc-100"
            >
              <Phone className="h-4 w-4 text-primary" />
              {t('header.hotline', { hotline: webEnv.NEXT_PUBLIC_STUDIO_HOTLINE })}
            </a>
            <Link
              href="/booking/lookup"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-white"
            >
              <Search className="h-4 w-4" />
              {t('header.lookupBooking')}
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
