export const SUPPORTED_LOCALES = ['vi', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'vi';
export const LOCALE_COOKIE_NAME = 'mb_locale';

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  return value === 'vi' || value === 'en';
}

export function normalizeLocale(value: string | null | undefined): Locale {
  if (!value) return DEFAULT_LOCALE;
  const lower = value.toLowerCase().trim();
  if (lower.startsWith('en')) return 'en';
  if (lower.startsWith('vi')) return 'vi';
  return DEFAULT_LOCALE;
}

export function getClientLocale(): Locale {
  if (typeof document === 'undefined') return DEFAULT_LOCALE;
  const cookieMatch = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${LOCALE_COOKIE_NAME}=`));
  if (cookieMatch) {
    const val = decodeURIComponent(cookieMatch.split('=')[1] ?? '');
    if (isSupportedLocale(val)) return val;
  }
  const htmlLang = document.documentElement?.lang;
  if (isSupportedLocale(htmlLang)) return htmlLang;
  return DEFAULT_LOCALE;
}
