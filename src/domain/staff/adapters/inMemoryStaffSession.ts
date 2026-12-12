import type { Locale } from '../../../shared/i18n/locale';
import type { StaffSessionPort } from '../ports/staffSessionPort';
import {
  type AuthenticatorSetup,
  type StaffAccount,
  type StaffActionLink,
  StaffSessionError,
  type StaffSignInResult,
} from '../types/staffSession';

/** Conta já dentro do console, com a segunda etapa no token. */
export function signedInStaffAccount(changes: Partial<StaffAccount> = {}): StaffAccount {
  return {
    uid: 'staff-lia',
    email: 'lia@useguide.test',
    emailVerified: true,
    hasPassword: true,
    secondFactorEnrolled: true,
    signedInWithSecondFactor: true,
    ...changes,
  };
}

/**
 * Sessão da equipe em memória, só para testes (AGENTS.md §2.2 item 7): guarda a conta, avisa quem observa
 * e falha com o código pedido em `failNext`.
 */
export class InMemoryStaffSession implements StaffSessionPort {
  account: StaffAccount | null = null;
  signInResult: StaffSignInResult = { status: 'signedIn' };
  authenticatorSetup: AuthenticatorSetup = { method: 'sms' };
  /** Idioma de cada e-mail enviado (confirmação e senha nova). */
  readonly emailLocales: Locale[] = [];
  /** Locatário da equipe; links de outro são recusados. */
  tenantId = 'equipe-test';
  /** Códigos de link ainda válidos e o e-mail da conta de cada um (usar apaga). */
  readonly actionCodes = new Map<string, string>();
  /** Senhas gravadas pelos links. */
  readonly resetPasswords: string[] = [];
  private readonly failures = new Map<keyof StaffSessionPort, string>();
  private readonly listeners = new Set<(account: StaffAccount | null) => void>();

  /** A próxima chamada a `method` falha com `code`. */
  failNext(method: keyof StaffSessionPort, code: string): void {
    this.failures.set(method, code);
  }

  /** Troca a conta como o Firebase faria (entrada, saída, token novo) e avisa quem observa. */
  setAccount(account: StaffAccount | null): void {
    this.account = account;
    for (const listener of this.listeners) listener(account);
  }

  observe(listener: (account: StaffAccount | null) => void): () => void {
    this.listeners.add(listener);
    queueMicrotask(() => {
      if (this.listeners.has(listener)) listener(this.account);
    });
    return () => {
      this.listeners.delete(listener);
    };
  }

  async signIn(email: string, _password: string): Promise<StaffSignInResult> {
    this.fail('signIn');
    if (this.signInResult.status === 'signedIn') this.setAccount(signedInStaffAccount({ email }));
    return this.signInResult;
  }

  async confirmSecondFactor(_code: string): Promise<void> {
    this.fail('confirmSecondFactor');
    this.setAccount(signedInStaffAccount());
  }

  async reauthenticate(_password: string): Promise<StaffSignInResult> {
    this.fail('reauthenticate');
    return this.signInResult;
  }

  async signInWithInviteToken(_token: string): Promise<void> {
    this.fail('signInWithInviteToken');
    this.setAccount(
      signedInStaffAccount({
        emailVerified: false,
        hasPassword: false,
        secondFactorEnrolled: false,
        signedInWithSecondFactor: false,
      })
    );
  }

  async createPassword(_password: string): Promise<void> {
    this.fail('createPassword');
    this.update({ hasPassword: true });
  }

  async sendEmailVerification(locale: Locale): Promise<void> {
    this.fail('sendEmailVerification');
    this.emailLocales.push(locale);
  }

  async refresh(): Promise<StaffAccount | null> {
    this.fail('refresh');
    this.setAccount(this.account);
    return this.account;
  }

  async startAuthenticator(): Promise<AuthenticatorSetup> {
    this.fail('startAuthenticator');
    return this.authenticatorSetup;
  }

  async sendEnrollmentCode(_phoneNumber: string): Promise<void> {
    this.fail('sendEnrollmentCode');
  }

  async finishAuthenticator(_code: string): Promise<void> {
    this.fail('finishAuthenticator');
    this.update({ secondFactorEnrolled: true, signedInWithSecondFactor: true });
  }

  async sendPasswordReset(_email: string, locale: Locale): Promise<void> {
    this.fail('sendPasswordReset');
    this.emailLocales.push(locale);
  }

  async applyEmailVerification(link: StaffActionLink): Promise<void> {
    this.fail('applyEmailVerification');
    this.consumeCode(link);
    this.update({ emailVerified: true });
  }

  async checkPasswordReset(link: StaffActionLink): Promise<string> {
    this.fail('checkPasswordReset');
    return this.codeEmail(link);
  }

  async confirmPasswordReset(link: StaffActionLink, password: string): Promise<void> {
    this.fail('confirmPasswordReset');
    this.consumeCode(link);
    this.resetPasswords.push(password);
  }

  async signOut(): Promise<void> {
    this.setAccount(null);
  }

  private codeEmail(link: StaffActionLink): string {
    if (link.tenantId !== this.tenantId) throw new StaffSessionError('LINK_WRONG_TENANT');
    const email = this.actionCodes.get(link.code);
    if (!email) throw new StaffSessionError('LINK_INVALID');
    return email;
  }

  private consumeCode(link: StaffActionLink): void {
    this.codeEmail(link);
    this.actionCodes.delete(link.code);
  }

  private update(changes: Partial<StaffAccount>): void {
    if (this.account) this.setAccount({ ...this.account, ...changes });
  }

  private fail(method: keyof StaffSessionPort): void {
    const code = this.failures.get(method);
    if (!code) return;
    this.failures.delete(method);
    throw new StaffSessionError(code);
  }
}
