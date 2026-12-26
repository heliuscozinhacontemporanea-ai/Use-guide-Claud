import { i18n } from '../../../shared/i18n';

/**
 * Traduz o `code` estável do backend (AGENTS.md §12.5); código sem texto cai no aviso geral. Com
 * `audience: 'partner'`, quem vende lê o que ele próprio pode resolver, quando há texto para isso.
 */
export function getBookingErrorMessage(error: unknown, audience?: 'partner'): string {
  const code = error instanceof Error ? error.message : '';
  const key = `bookings.errors.${code}`;
  return code && i18n.exists(key)
    ? i18n.t(key, { context: audience })
    : i18n.t('bookings.errors.INTERNAL_ERROR');
}
