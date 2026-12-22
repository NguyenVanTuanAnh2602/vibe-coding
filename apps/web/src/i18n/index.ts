export {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  SUPPORTED_LOCALES,
  getClientLocale,
  isSupportedLocale,
  normalizeLocale,
  type Locale,
} from './config';
export {
  MESSAGES_BY_LOCALE,
  createTranslator,
  translate,
  type MessageKey,
  type TranslationValues,
  type Translator,
} from './translator';
export { translateValidationMessage } from './validation';
export { I18nProvider, useI18n } from './i18n-context';
