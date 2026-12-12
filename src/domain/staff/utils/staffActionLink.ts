import type { StaffActionLink } from '../types/staffSession';

/** Os dois links de e-mail que a equipe recebe: confirmar o e-mail (CV3) e criar a senha nova (EN1b). */
export type StaffActionMode = 'verifyEmail' | 'resetPassword';

/** O que a página de ação mostra quando o link não serve. */
export type StaffActionFailure = 'passwordLinkInvalid' | 'emailLinkInvalid' | 'retry';

/**
 * Lê o endereço da página de ação (`?mode=&oobCode=&tenantId=`, formato dos links do Firebase). Sem modo
 * conhecido ou sem código, `link` é nulo e a tela diz que o link não vale.
 */
export function parseStaffActionLink(search: URLSearchParams): {
  mode: StaffActionMode | null;
  link: StaffActionLink | null;
} {
  const raw = search.get('mode');
  const mode = raw === 'verifyEmail' || raw === 'resetPassword' ? raw : null;
  const code = search.get('oobCode')?.trim();
  return { mode, link: mode && code ? { code, tenantId: search.get('tenantId') } : null };
}

/** Códigos em que o link já não serve; os demais (sem internet, serviço fora) deixam tentar de novo. */
const DEAD_LINK = new Set(['LINK_INVALID', 'INVALID_CREDENTIALS', 'ACCOUNT_DISABLED']);

/**
 * Falha ao usar o link → o que mostrar. Link de outro locatário (ou sem modo) é a CA3b em qualquer modo;
 * link de senha vencido é a CA3, que leva ao "Esqueci a senha".
 */
export function staffActionFailure(mode: StaffActionMode | null, code: string): StaffActionFailure {
  if (code === 'LINK_WRONG_TENANT' || mode === null) return 'emailLinkInvalid';
  if (!DEAD_LINK.has(code)) return 'retry';
  return mode === 'resetPassword' ? 'passwordLinkInvalid' : 'emailLinkInvalid';
}
