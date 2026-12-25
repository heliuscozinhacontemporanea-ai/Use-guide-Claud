import type { AuthIdentity, SignInMethod, UserSession } from './auth';

export interface AuthPort {
  registerWithEmail(email: string, password: string): Promise<UserSession>;

  loginWithEmail(email: string, password: string): Promise<UserSession>;

  loginWithSocialGoogle(): Promise<UserSession>;

  /** Abre a sessão com o token que o servidor devolveu depois de conferir o código. */
  loginWithToken(token: string): Promise<UserSession>;

  logout(): Promise<void>;

  resetPassword(email: string): Promise<void>;

  /** Envia o link de confirmação do e-mail da conta atual, no idioma informado (D22). */
  sendEmailVerification(locale: string): Promise<void>;

  /** Relê a conta no Firebase; se o e-mail já foi confirmado, renova o token para o backend saber. */
  refreshEmailVerified(): Promise<boolean>;

  /** Aplica o código do link de confirmação (página de ação da conta). */
  applyEmailVerificationCode(code: string): Promise<void>;

  verifyResetCode(code: string): Promise<string>;

  confirmReset(code: string, newPass: string): Promise<void>;

  subscribeToAuthState(callback: (session: UserSession | null) => void): () => void;

  reauthenticate(email: string, currentPassword: string): Promise<void>;

  /** Confirma a identidade de quem entrou com Google (não tem senha no Firebase Auth). */
  reauthenticateWithGoogle(): Promise<void>;

  /** Como a conta atual entra; sem senha nem Google, é pelo código do e-mail. */
  signInMethod(): SignInMethod;

  changePassword(newPassword: string): Promise<void>;

  getCurrentUser(): AuthIdentity | null;

  getIdToken(forceRefresh?: boolean): Promise<string | null>;
}
