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
