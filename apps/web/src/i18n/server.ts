import { cookies } from 'next/headers';
import { LOCALE_COOKIE_NAME, normalizeLocale, type Locale } from './config';
import { createTranslator, type Translator } from './translator';

export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  return normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);
}

export async function getServerI18n(): Promise<{ locale: Locale; t: Translator }> {
  const locale = await getServerLocale();
  return { locale, t: createTranslator(locale) };
}
