'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, Phone, X } from 'lucide-react';
import { buttonClasses } from '@/components/ui/button';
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

  const isActive = (href: string) =>
    href === '/' || href === '/booking' ? pathname === href : pathname.startsWith(href);
  const telHref = `tel:${webEnv.NEXT_PUBLIC_STUDIO_HOTLINE.replace(/\s+/g, '')}`;

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white text-zinc-950">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="shrink-0 whitespace-nowrap font-display text-lg font-extrabold tracking-tight"
        >
          {webEnv.NEXT_PUBLIC_STUDIO_NAME}
        </Link>

        <nav className="hidden h-full items-center gap-6 lg:flex" aria-label={t('header.navAria')}>
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-full items-center border-b-2 pt-0.5 text-sm font-medium transition-colors',
                  active
                    ? 'border-primary text-zinc-950'
                    : 'border-transparent text-zinc-600 hover:text-zinc-950',
                )}
              >
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-4">
          <LanguageSwitcher className="hidden lg:inline-flex" />
          <a
            href={telHref}
            className="hidden items-center gap-1.5 font-mono text-sm font-semibold hover:text-primary sm:inline-flex"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            {webEnv.NEXT_PUBLIC_STUDIO_HOTLINE}
          </a>
          <Link href="/booking" className={buttonClasses({ className: 'h-10' })}>
            {t('header.bookNow')}
          </Link>
          <button
            type="button"
            className="-mr-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg lg:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t('header.closeMenu') : t('header.openMenu')}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="absolute inset-x-0 top-full border-b border-zinc-200 bg-white px-4 pb-6 shadow-xl shadow-zinc-950/10 sm:px-6 lg:hidden">
          <nav className="divide-y divide-zinc-200" aria-label={t('header.mobileNavAria')}>
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-14 items-center text-base font-medium',
                    active ? 'text-primary' : 'text-zinc-950',
                  )}
                >
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center justify-between gap-4 border-t border-zinc-200 pt-5">
            <a
              href={telHref}
              className="inline-flex h-11 items-center gap-2 text-base font-semibold"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {t('header.hotline', {
                hotline: webEnv.NEXT_PUBLIC_STUDIO_HOTLINE,
              })}
            </a>
            <LanguageSwitcher />
          </div>
        </div>
      ) : null}
    </header>
  );
}
