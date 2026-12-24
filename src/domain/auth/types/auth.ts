export enum UserRole {
  ADMIN = 'admin',
  PARTNER = 'partner',
  USER = 'user',
}

export interface AuthIdentity {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  isAnonymous: boolean;
}

export interface UserSession extends AuthIdentity {
  role: UserRole;
}

/** Código de entrada pedido neste aparelho; sem o `deviceToken`, o código do e-mail não vale (D56). */
export interface SignInCodeRequest {
  email: string;
  deviceToken: string;
  /** ISO 8601. */
  expiresAt: string;
}

/** O que a conferência do código respondeu; só `ok` abre a sessão. */
export type SignInCodeResult =
  | { status: 'ok'; passwordRemoved: boolean }
  | { status: 'wrong'; attemptsLeft: number }
  | { status: 'expired' }
  | { status: 'exhausted' };

/** Como a pessoa confirma que é ela antes de excluir a conta. */
export type SignInMethod = 'password' | 'google' | 'code';

/**
 * Entrar e criar conta, do jeito que as telas de acesso usam. Quem monta (o domínio `user`) grava o
 * perfil junto; o `auth` cuida só da sessão (B77).
 */
export interface AccountEntryActions {
  login: (email: string, password: string) => Promise<unknown>;
  signUp: (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    phone: string
  ) => Promise<unknown>;
  loginWithGoogle: () => Promise<unknown>;
  forgotPassword: (email: string) => Promise<void>;
  /** Envia 6 números para o e-mail (D56); quem nunca entrou ganha a conta ao confirmar. */
  requestCode: (email: string) => Promise<SignInCodeRequest>;
  enterWithCode: (request: SignInCodeRequest, code: string) => Promise<SignInCodeResult>;
}
