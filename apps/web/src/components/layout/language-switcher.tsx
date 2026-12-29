'use client';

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
      className={cn('inline-flex items-center text-sm', className)}
      role="group"
      aria-label={t('language.switchAria')}
    >
      {SUPPORTED_LOCALES.map((loc) => {
        const active = locale === loc;
        return (
          <button
            key={loc}
            type="button"
            onClick={() => setLocale(loc)}
            aria-pressed={active}
            aria-label={t(`language.${loc}Full`)}
            className={cn(
              'h-9 min-w-9 cursor-pointer rounded-md px-1.5 font-semibold underline-offset-4 transition-colors',
              isDark
                ? active
                  ? 'text-white underline'
                  : 'text-zinc-400 hover:text-white'
                : active
                  ? 'text-zinc-950 underline'
                  : 'text-zinc-500 hover:text-zinc-950',
            )}
          >
            {t(`language.${loc}`)}
          </button>
        );
      })}
    </div>
  );
}
