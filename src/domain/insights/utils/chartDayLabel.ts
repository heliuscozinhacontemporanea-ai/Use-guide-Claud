import { normalizeLocale } from '../../../shared/i18n/locale';

/**
 * Dia do gráfico (`AAAA-MM-DD`) no idioma ativo: "03/12", "Dec 3", "3 déc.". Fora do português o mês vai
 * por extenso, porque "03/12" em inglês se lê como 12 de março.
 */
export function chartDayLabel(day: string, locale: string): string {
  const options: Intl.DateTimeFormatOptions =
    normalizeLocale(locale) === 'pt-BR'
      ? { day: '2-digit', month: '2-digit' }
      : { day: 'numeric', month: 'short' };
  // O dia já vem no fuso do negócio: em UTC, o fuso do aparelho não troca a data.
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(day));
}
