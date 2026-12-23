import { i18n } from '../../../shared/i18n';

/** Traduz o `code` estável do backend (AGENTS.md §12.5); código sem texto cai no aviso geral. */
export function getBookingErrorMessage(error: unknown): string {
  const code = error instanceof Error ? error.message : '';
  const key = `bookings.errors.${code}`;
  return code && i18n.exists(key) ? i18n.t(key) : i18n.t('bookings.errors.INTERNAL_ERROR');
}
