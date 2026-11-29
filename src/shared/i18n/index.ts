export {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  SUPPORTED_LOCALES,
  normalizeLocale,
  readSavedLocale,
  resolvePreferredLocale,
  getLocaleDisplayLabel,
  type Locale,
} from './locale';
export { ensureLocaleLoaded, i18n } from './config';
export {
  isCrawler,
  resolveHomeRedirect,
  resolveInitialLocale,
  suggestedLocaleFor,
} from './initialLocale';
export { onLocaleChoice, saveLocaleChoice, type LocaleChoiceSource } from './localeChoice';
export {
  DESTINATION_BASE_PATHS,
  destinationPath,
  LOCALIZED_ROUTES,
  localizedPath,
  parseDestinationPath,
  parseDestinationsIndexPath,
  parseLocalizedPath,
  ROUTE_KEYS,
  resolveLocaleFromPathname,
  switchLocalePath,
  type RouteKey,
} from './localizedRoutes';
