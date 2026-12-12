/** Como a segunda etapa chega: app autenticador em produção, SMS no emulador local. */
export type SecondFactorMethod = 'totp' | 'sms';

/** A conta da equipe aberta neste navegador, sem tipo do SDK (§3.1). */
export interface StaffAccount {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  /** Já criou a senha (a conta nasce do convite sem senha). */
  hasPassword: boolean;
  secondFactorEnrolled: boolean;
  /** Esta sessão entrou com a segunda etapa. */
  signedInWithSecondFactor: boolean;
}

export type StaffSignInResult =
  | { status: 'signedIn' }
  | { status: 'secondFactor'; method: SecondFactorMethod };

/** Link de e-mail da equipe aberto na página de ação do console (`/conta/acao`), como veio no endereço. */
export interface StaffActionLink {
  code: string;
  /** Locatário do link; o console só aceita o da equipe. */
  tenantId: string | null;
}

/**
 * Estado do endereço da entrada (EN1) vindo da página de ação: o e-mail para preencher (CA2b) ou o
 * "Esqueci a senha" aberto (CA3). Vai no histórico do navegador, nunca no endereço.
 */
export interface StaffSignInIntent {
  email?: string;
  forgot?: boolean;
}

export type AuthenticatorSetup =
  | { method: 'totp'; qrCodeUrl: string; secretKey: string }
  | { method: 'sms' };

/** Erro de entrada com `code` estável; a tela traduz por `errors:<CODE>` (§10.2, §12.5). */
export class StaffSessionError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'StaffSessionError';
  }
}
