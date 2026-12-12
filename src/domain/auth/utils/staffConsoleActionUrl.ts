import { ACCOUNT_ACTION_PATH } from '../../../shared/constants/accountActionPath';
import { CONSOLE_DEV_PORT, CONSOLE_URL } from '../../../shared/constants/consoleUrl';

/**
 * Link de e-mail de uma conta da equipe (`tenantId` no link, D44 fase 0c, opção A): a página de ação do
 * app só repassa o endereço para a do console, com os mesmos parâmetros, sempre para o mesmo console.
 * Sem `tenantId` o link é de comprador ou de parceiro e fica no app (D22): `null`.
 */
export function staffConsoleActionUrl(
  location: { protocol: string; hostname: string; search: string },
  devPort: string = CONSOLE_DEV_PORT
): string | null {
  if (!new URLSearchParams(location.search).get('tenantId')) return null;
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const origin = local ? `${location.protocol}//${location.hostname}:${devPort}` : CONSOLE_URL;
  return `${origin}${ACCOUNT_ACTION_PATH}${location.search}`;
}
