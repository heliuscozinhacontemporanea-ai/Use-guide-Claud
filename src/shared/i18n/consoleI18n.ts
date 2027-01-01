import { type BackendModule, createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { consolePtBR } from './consoleResources';
import {
  DEFAULT_LOCALE,
  type Locale,
  normalizeLocale,
  persistLocale,
  resolvePreferredLocale,
  SUPPORTED_LOCALES,
} from './locale';
import { singlePeriod } from './singlePeriod';

const LOCALE_LOADERS: Record<string, () => Promise<Record<string, unknown>>> = {
  en: () => import('./consoleResources.en').then((module) => ({ ...module.consoleEn })),
  fr: () => import('./consoleResources.fr').then((module) => ({ ...module.consoleFr })),
};
const pendingLocales = new Map<string, Promise<Record<string, unknown>>>();

function fetchLocale(language: string): Promise<Record<string, unknown>> | null {
  const load = LOCALE_LOADERS[language];
  if (!load) return null;
  let pending = pendingLocales.get(language);
  if (!pending) {
    pending = load();
    pendingLocales.set(language, pending);
    pending.catch(() => pendingLocales.delete(language));
  }
  return pending;
}

const lazyLocaleBackend: BackendModule = {
  type: 'backend',
  init: () => undefined,
  read: (language, _namespace, callback) => {
    const pending = fetchLocale(language);
    if (!pending) {
      callback(null, {});
      return;
    }
    pending.then(
      (translation) => callback(null, translation),
      (error: unknown) => callback(error instanceof Error ? error : new Error(String(error)), null)
    );
  },
};

/**
 * Instância própria do console da equipe (D44): os textos do app nunca entram no bundle do console.
 * `initReactI18next` a torna a instância dos componentes de `src/ui`, que usam `common.*` e `settings.back`.
 */
export const consoleI18n = createInstance();

const initialLocale = resolvePreferredLocale();

/** Resolve quando o idioma inicial está pronto; o console só pinta depois, para não piscar em português. */
export const consoleI18nReady = consoleI18n
  .use(lazyLocaleBackend)
  .use(singlePeriod)
  .use(initReactI18next)
  .init({
    resources: { 'pt-BR': { translation: consolePtBR } },
    partialBundledLanguages: true,
    lng: initialLocale,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: [...SUPPORTED_LOCALES],
    defaultNS: 'translation',
    postProcess: singlePeriod.name,
    interpolation: { escapeValue: false },
    load: 'currentOnly',
    react: { useSuspense: false },
  });

function syncHtmlLang(locale: string): void {
  const normalized = normalizeLocale(locale);
  if (normalized && typeof document !== 'undefined') document.documentElement.lang = normalized;
}
syncHtmlLang(initialLocale);
consoleI18n.on('languageChanged', syncHtmlLang);

/** Troca escolhida pela pessoa em Minha conta: grava a escolha (D10) e espera o idioma chegar. */
export async function chooseConsoleLocale(locale: Locale): Promise<void> {
  persistLocale(locale);
  await consoleI18n.changeLanguage(locale);
}
