'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Briefcase,
  CalendarClock,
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
  {
    href: '/admin',
    labelKey: 'admin.sidebar.nav.dashboard',
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: '/admin/bookings',
    labelKey: 'admin.sidebar.nav.bookings',
    icon: ClipboardList,
  },
  {
    href: '/admin/calendar',
    labelKey: 'admin.sidebar.nav.calendar',
    icon: CalendarClock,
  },
  { href: '/admin/crews', labelKey: 'admin.sidebar.nav.crews', icon: Video },
  {
    href: '/admin/services',
    labelKey: 'admin.sidebar.nav.services',
    icon: Briefcase,
  },
  { href: '/admin/users', labelKey: 'admin.sidebar.nav.users', icon: Users },
  {
    href: '/admin/profile',
    labelKey: 'admin.sidebar.nav.profile',
    icon: UserCog,
  },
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
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-zinc-950 p-4 text-zinc-300">
      <div>
        <div className="flex items-center justify-between px-3 pb-3 pt-2">
          <Link href="/admin" className="flex items-center font-display text-lg font-extrabold">
            <span className="tracking-tight text-white">{t('admin.sidebar.brandTitle')}</span>
          </Link>
          <button
            type="button"
            className="cursor-pointer rounded-lg p-2.5 text-zinc-300 hover:bg-zinc-800 hover:text-white lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label={t('admin.sidebar.closeNavAria')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 space-y-1" aria-label={t('admin.sidebar.navAria')}>
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center min-h-11 gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150',
                  active
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-300 hover:bg-zinc-800 hover:text-white',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 border-t border-zinc-800 pt-3">
        <div className="flex items-center justify-between px-3">
          <span className="text-sm">{t('language.label')}</span>
          <LanguageSwitcher tone="dark" />
        </div>

        <Link
          href="/"
          target="_blank"
          className="flex min-h-11 items-center justify-between rounded-lg px-3 text-sm font-medium transition-colors hover:bg-zinc-800 hover:text-white"
        >
          <span>{t('admin.sidebar.viewCustomerSite')}</span>
          <ExternalLink className="h-4 w-4" />
        </Link>

        {user ? (
          <div className="mt-2 border-t border-zinc-800 px-3 pt-4">
            <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
            <p className="truncate text-[13px] text-zinc-400">{user.email}</p>
            <button
              type="button"
              className="mt-3 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-700 text-sm font-semibold text-white transition-colors hover:border-white"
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
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between bg-zinc-950 px-4 text-white lg:hidden">
        <div className="flex items-center font-display text-base font-extrabold">
          <span>{t('admin.sidebar.mobileBrandTitle')}</span>
        </div>
        <button
          type="button"
          className="cursor-pointer -mr-2 rounded-lg p-2.5"
          onClick={() => setMobileOpen(true)}
          aria-label={t('admin.sidebar.openNavAria')}
        >
          <Menu className="h-6 w-6" />
        </button>
      </div>

      {/* Mobile slide-over */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-2xl">{navContent}</aside>
        </div>
      ) : null}

      {/* Desktop fixed sidebar */}
      <aside className="hidden w-64 shrink-0 bg-zinc-950 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>
    </>
  );
}
