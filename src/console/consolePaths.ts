import { STAFF_INVITE_PATH } from '../domain/staff';
import { ACCOUNT_ACTION_PATH } from '../shared/constants/accountActionPath';

/**
 * Endereços do console fora das ferramentas (D44). O convite traz o token depois do `#`. Os links de
 * e-mail da equipe abrem no mesmo caminho da página de ação do app, que os repassa para cá (fase 0c).
 */
export const CONSOLE_PATHS = {
  home: '/',
  accountAction: ACCOUNT_ACTION_PATH,
  signIn: '/entrar',
  invite: STAFF_INVITE_PATH,
  firstAccess: '/primeiro-acesso',
  before: '/antes-de-comecar',
} as const;
