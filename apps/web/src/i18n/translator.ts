import enMessages from './messages/en.json';
import viMessages from './messages/vi.json';
import { DEFAULT_LOCALE, type Locale } from './config';

type Messages = typeof viMessages;

type NestedKeyOf<ObjectType extends Record<string, unknown>> = {
  [Key in keyof ObjectType & string]: ObjectType[Key] extends Record<string, unknown>
    ? `${Key}.${NestedKeyOf<ObjectType[Key]>}`
    : Key;
}[keyof ObjectType & string];

export type MessageKey = NestedKeyOf<Messages>;
export type TranslationValues = Record<string, string | number>;
export type Translator = (key: MessageKey, values?: TranslationValues) => string;

export const MESSAGES_BY_LOCALE: Record<Locale, Messages> = {
  vi: viMessages,
  en: enMessages,
};

function resolvePath(obj: Record<string, unknown>, path: string): string | undefined {
  let current: unknown = obj;
  for (const segment of path.split('.')) {
    if (current === null || typeof current !== 'object' || !(segment in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return typeof current === 'string' ? current : undefined;
}

function interpolate(template: string, values?: TranslationValues): string {
  if (!values) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (match, token: string) => {
    const replacement = values[token];
    return replacement !== undefined ? String(replacement) : match;
  });
}

export function translate(
  locale: Locale,
  key: MessageKey,
  values?: TranslationValues,
): string {
  const dict = MESSAGES_BY_LOCALE[locale] ?? MESSAGES_BY_LOCALE[DEFAULT_LOCALE];
  const raw =
    resolvePath(dict as unknown as Record<string, unknown>, key) ??
    resolvePath(MESSAGES_BY_LOCALE[DEFAULT_LOCALE] as unknown as Record<string, unknown>, key) ??
    key;
  return interpolate(raw, values);
}

export function createTranslator(locale: Locale = DEFAULT_LOCALE): Translator {
  return (key: MessageKey, values?: TranslationValues) => translate(locale, key, values);
}
