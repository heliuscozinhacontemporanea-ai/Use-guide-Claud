import type { Locale } from '../../../shared/i18n/locale';
import type {
  AuthenticatorSetup,
  StaffAccount,
  StaffActionLink,
  StaffSignInResult,
} from '../types/staffSession';

/** Entrada da equipe no locatário próprio (D44): senha, segunda etapa e primeiro acesso. */
export interface StaffSessionPort {
  /** Chama `listener` com a conta atual e a cada troca de token; devolve como parar. */
  observe(listener: (account: StaffAccount | null) => void): () => void;
  signIn(email: string, password: string): Promise<StaffSignInResult>;
  /** Termina a entrada (ou a reautenticação) pendente com o código da segunda etapa. */
  confirmSecondFactor(code: string): Promise<void>;
  /** Confirma a senha de novo; a segunda etapa vem em seguida (aprovar sozinho, §7.11). */
  reauthenticate(password: string): Promise<StaffSignInResult>;
  signInWithInviteToken(token: string): Promise<void>;
  createPassword(password: string): Promise<void>;
  /** Link de confirmação do e-mail, no idioma de quem recebe (§12.5). */
  sendEmailVerification(locale: Locale): Promise<void>;
  /** Relê a conta (e-mail confirmado, senha, segunda etapa), avisa quem observa e a devolve. */
  refresh(): Promise<StaffAccount | null>;
  startAuthenticator(): Promise<AuthenticatorSetup>;
  /** Só no emulador (SMS): manda o código para o celular informado. */
  sendEnrollmentCode(phoneNumber: string): Promise<void>;
  finishAuthenticator(code: string): Promise<void>;
  /** Link para a senha nova, no idioma de quem pede (§12.5). */
  sendPasswordReset(email: string, locale: Locale): Promise<void>;
  /**
   * Confirma o e-mail pelo link (CA1) e relê a conta, se estiver aberta. Falha com `LINK_WRONG_TENANT`
   * (link de outro locatário) ou `LINK_INVALID` (já usado, vencido ou adulterado).
   */
  applyEmailVerification(link: StaffActionLink): Promise<void>;
  /** Confere o link da senha nova (CA2) e devolve o e-mail da conta; falha como `applyEmailVerification`. */
  checkPasswordReset(link: StaffActionLink): Promise<string>;
  /** Grava a senha nova pelo link; o Firebase encerra as sessões abertas da conta. */
  confirmPasswordReset(link: StaffActionLink, password: string): Promise<void>;
  signOut(): Promise<void>;
}
