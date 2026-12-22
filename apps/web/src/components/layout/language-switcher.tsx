'use client';

import { Globe } from 'lucide-react';
import { SUPPORTED_LOCALES, useI18n } from '@/i18n';
import { cn } from '@/lib/format';

export function LanguageSwitcher({
  className,
  tone = 'light',
}: {
  className?: string;
  tone?: 'light' | 'dark';
}) {
  const { locale, setLocale, t } = useI18n();
  const isDark = tone === 'dark';

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-lg border p-0.5 text-xs',
        isDark
          ? 'border-zinc-700/80 bg-zinc-900/90 text-zinc-300'
          : 'border-zinc-300 bg-white text-zinc-700',
        className,
      )}
      role="group"
      aria-label={t('language.switchAria')}
    >
      <Globe
        className={cn('mx-1.5 h-3.5 w-3.5', isDark ? 'text-zinc-400' : 'text-zinc-500')}
        aria-hidden="true"
      />
      {SUPPORTED_LOCALES.map((loc) => {
        const active = locale === loc;
        return (
          <button
            key={loc}
            type="button"
            onClick={() => setLocale(loc)}
            aria-pressed={active}
            className={cn(
              'cursor-pointer rounded-md px-2 py-1 font-semibold transition-colors',
              active
                ? 'bg-primary text-white shadow-sm'
                : isDark
                  ? 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950',
            )}
          >
            {t(`language.${loc}`)}
          </button>
        );
      })}
    </div>
  );
}
