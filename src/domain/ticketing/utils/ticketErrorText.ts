import { i18n } from '../../../shared/i18n';
import { apiErrorText } from '../../../shared/utils/apiErrorText';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';

/**
 * Motivo de uma recusa de ingressos no idioma ativo, pelo `code` do servidor (AGENTS.md §12.5). Código
 * sem texto próprio (acesso, dado inexistente) segue a regra comum do `apiErrorText`.
 */
export function ticketErrorText(error: unknown, fallbackText: string, language: string): string {
  const key = `errors.ticketing.${stableErrorCode(error)}`;
  return i18n.exists(key)
    ? i18n.t(key, { lng: language })
    : apiErrorText(error, fallbackText, language);
}
