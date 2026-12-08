import { STAFF_INVITE_PATH } from '../domain/staff';

/** Endereços do console fora das ferramentas (D44). O convite traz o token depois do `#`. */
export const CONSOLE_PATHS = {
  home: '/',
  signIn: '/entrar',
  invite: STAFF_INVITE_PATH,
  firstAccess: '/primeiro-acesso',
  before: '/antes-de-comecar',
} as const;
