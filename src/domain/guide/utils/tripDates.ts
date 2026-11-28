/** Fuso dos destinos com curadoria (todos no Ceará). */
export const DESTINATION_TIME_ZONE = 'America/Fortaleza';

/** Hoje no fuso do destino, como data do calendário (AAAA-MM-DD). */
export function todayInDestination(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: DESTINATION_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Saída no mesmo dia ou depois da chegada, e chegada a partir de hoje no destino. */
export function isValidTripRange(from: string, to: string, today: string): boolean {
  return DATE_ONLY.test(from) && DATE_ONLY.test(to) && from >= today && to >= from;
}

/** "12–16 de dez." no idioma ativo; as datas são do calendário, sem fuso. */
export function formatTripRange(from: string, to: string, locale: string): string {
  const format = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  return format.formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`));
}
