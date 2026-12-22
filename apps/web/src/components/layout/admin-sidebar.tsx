'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  Camera,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCog,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context';
import { useI18n, type MessageKey } from '@/i18n';
import { cn } from '@/lib/format';
import { LanguageSwitcher } from './language-switcher';

const ADMIN_NAV: readonly {
  href: string;
  labelKey: MessageKey;
  icon: typeof LayoutDashboard;
  exact?: boolean;
}[] = [
  { href: '/admin', labelKey: 'admin.sidebar.nav.dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/bookings', labelKey: 'admin.sidebar.nav.bookings', icon: ClipboardList },
  { href: '/admin/calendar', labelKey: 'admin.sidebar.nav.calendar', icon: CalendarClock },
  { href: '/admin/crews', labelKey: 'admin.sidebar.nav.crews', icon: Video },
  { href: '/admin/services', labelKey: 'admin.sidebar.nav.services', icon: Briefcase },
  { href: '/admin/users', labelKey: 'admin.sidebar.nav.users', icon: Users },
  { href: '/admin/profile', labelKey: 'admin.sidebar.nav.profile', icon: UserCog },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-zinc-950 p-4 text-zinc-200">
      <div>
        <div className="flex items-center justify-between border-b border-zinc-800/90 pb-5">
          <Link href="/admin" className="flex items-center gap-2.5 font-bold text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-primary/30">
              <Camera className="h-4 w-4" />
            </span>
            <span className="text-sm tracking-tight">{t('admin.sidebar.brandTitle')}</span>
          </Link>
          <button
            type="button"
            className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label={t('admin.sidebar.closeNavAria')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 space-y-1" aria-label={t('admin.sidebar.navAria')}>
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150',
                  active
                    ? 'bg-primary text-white shadow-md shadow-primary/25'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-white',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-zinc-800/90 pt-4">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-medium text-zinc-400">{t('language.label')}</span>
          <LanguageSwitcher tone="dark" />
        </div>

        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5 text-xs font-semibold text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-white"
        >
          <span>{t('admin.sidebar.viewCustomerSite')}</span>
          <ExternalLink className="h-3.5 w-3.5 text-primary" />
        </Link>

        {user ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-3.5">
            <p className="truncate text-sm font-bold text-white">{user.fullName}</p>
            <p className="truncate text-xs text-zinc-400">{user.email}</p>
            <button
              type="button"
              className="mt-3 inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 transition-colors hover:border-primary hover:bg-primary hover:text-white"
              onClick={() => void handleLogout()}
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('admin.sidebar.logout')}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-800 border-t-2 border-t-primary bg-zinc-950 px-4 text-white lg:hidden">
        <div className="flex items-center gap-2 text-sm font-bold">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white">
            <Camera className="h-4 w-4" />
          </span>
          <span>{t('admin.sidebar.mobileBrandTitle')}</span>
        </div>
        <button
          type="button"
          className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-zinc-100"
          onClick={() => setMobileOpen(true)}
          aria-label={t('admin.sidebar.openNavAria')}
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile slide-over */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-zinc-800 bg-zinc-950 shadow-2xl">
            {navContent}
          </aside>
        </div>
      ) : null}

      {/* Desktop fixed sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-zinc-800 bg-zinc-950 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>
    </>
  );
}
