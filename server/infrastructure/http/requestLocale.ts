import type { Request } from 'express';
import { DEFAULT_LOCALE, type Locale, SUPPORTED_LOCALES } from '../../shared/kernel/locale';

/** Idioma do aparelho pelo `Accept-Language`, para quem ainda não escolheu um (AGENTS.md §12.5). */
export function requestLocale(req: Request): Locale {
  const wanted = req.acceptsLanguages(...SUPPORTED_LOCALES, 'pt');
  return SUPPORTED_LOCALES.find((locale) => locale === wanted) ?? DEFAULT_LOCALE;
}
