import {
  type Auth,
  applyActionCode,
  confirmPasswordReset,
  EmailAuthProvider,
  getMultiFactorResolver,
  type MultiFactorError,
  type MultiFactorResolver,
  type MultiFactorSession,
  multiFactor,
  onIdTokenChanged,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  RecaptchaVerifier,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signOut,
  TotpMultiFactorGenerator,
  type TotpSecret,
  type User,
  updatePassword,
  verifyPasswordResetCode,
} from 'firebase/auth';
import type { Locale } from '../../../shared/i18n/locale';
import { useEmulators } from '../../../shared/infrastructure/firebase/emulators';
import { getStaffAuth } from '../../../shared/infrastructure/firebase/staffFirebaseAuth';
import type { StaffSessionPort } from '../ports/staffSessionPort';
import {
  type AuthenticatorSetup,
  type SecondFactorMethod,
  type StaffAccount,
  type StaffActionLink,
  StaffSessionError,
  type StaffSignInResult,
} from '../types/staffSession';
import { staffAuthErrorCode } from '../utils/staffAuthErrorCode';

/** Emissor mostrado no app autenticador; nome do produto, igual em todos os idiomas. */
const TOTP_ISSUER = 'Use Guide';

type PendingSignIn = {
  resolver: MultiFactorResolver;
  method: SecondFactorMethod;
  verificationId?: string;
};
type PendingEnrollment =
  | { method: 'totp'; secret: TotpSecret }
  | { method: 'sms'; session: MultiFactorSession; verificationId?: string };

function sessionError(error: unknown): StaffSessionError {
  return error instanceof StaffSessionError
    ? error
    : new StaffSessionError(staffAuthErrorCode(error));
}

async function accountOf(user: User): Promise<StaffAccount> {
  const token = await user.getIdTokenResult();
  return {
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    hasPassword: user.providerData.some((provider) => provider.providerId === 'password'),
    secondFactorEnrolled: multiFactor(user).enrolledFactors.length > 0,
    signedInWithSecondFactor: Boolean(token.signInSecondFactor),
  };
}

/**
 * Conta da equipe no Firebase Auth, no locatário da equipe (D44). Segunda etapa pelo app autenticador
 * (TOTP) em produção; no emulador local, por SMS, que o emulador aceita sem reCAPTCHA real.
 */
export class FirebaseStaffSession implements StaffSessionPort {
  private pendingSignIn: PendingSignIn | null = null;
  private pendingEnrollment: PendingEnrollment | null = null;
  /** O mesmo cadastro para quem pedir de novo antes de terminar (o StrictMode monta a tela duas vezes). */
  private starting: Promise<AuthenticatorSetup> | null = null;
  private verifier: RecaptchaVerifier | null = null;
  private readonly listeners = new Set<(account: StaffAccount | null) => void>();

  observe(listener: (account: StaffAccount | null) => void): () => void {
    this.listeners.add(listener);
    const stop = onIdTokenChanged(getStaffAuth(), (user) => {
      void this.emit(user, listener);
    });
    return () => {
      this.listeners.delete(listener);
      stop();
    };
  }

  async signIn(email: string, password: string): Promise<StaffSignInResult> {
    const auth = getStaffAuth();
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return { status: 'signedIn' };
    } catch (error) {
      return this.challengeFrom(auth, error);
    }
  }

  async confirmSecondFactor(code: string): Promise<void> {
    const pending = this.pendingSignIn;
    const hint = pending?.resolver.hints[0];
    if (!pending || !hint) throw new StaffSessionError('CODE_EXPIRED');
    try {
      const assertion =
        pending.method === 'totp'
          ? TotpMultiFactorGenerator.assertionForSignIn(hint.uid, code)
          : PhoneMultiFactorGenerator.assertion(
              PhoneAuthProvider.credential(pending.verificationId ?? '', code)
            );
      await pending.resolver.resolveSignIn(assertion);
      this.pendingSignIn = null;
    } catch (error) {
      throw sessionError(error);
    }
  }

  async reauthenticate(password: string): Promise<StaffSignInResult> {
    const auth = getStaffAuth();
    const user = auth.currentUser;
    if (!user?.email) throw new StaffSessionError('UNAUTHENTICATED');
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
      return { status: 'signedIn' };
    } catch (error) {
      return this.challengeFrom(auth, error);
    }
  }

  async signInWithInviteToken(token: string): Promise<void> {
    try {
      await signInWithCustomToken(getStaffAuth(), token);
    } catch (error) {
      throw sessionError(error);
    }
  }

  async createPassword(password: string): Promise<void> {
    const user = this.currentUser();
    try {
      await updatePassword(user, password);
      // Trocar a senha revoga as sessões anteriores, e o backend confere a revogação (`checkRevoked`). Entrar
      // de novo com a senha nova dá um token com `auth_time` depois da revogação, e a sessão continua.
      if (user.email) {
        await reauthenticateWithCredential(
          user,
          EmailAuthProvider.credential(user.email, password)
        );
      }
    } catch (error) {
      throw sessionError(error);
    }
    await this.refresh();
  }

  async sendEmailVerification(locale: Locale): Promise<void> {
    const user = this.currentUser();
    // O Firebase escolhe o modelo do e-mail pelo idioma da instância.
    getStaffAuth().languageCode = locale;
    try {
      await sendEmailVerification(user);
    } catch (error) {
      throw sessionError(error);
    }
  }

  async refresh(): Promise<StaffAccount | null> {
    const user = getStaffAuth().currentUser;
    if (!user) return null;
    try {
      await user.reload();
      // O token novo leva o e-mail confirmado ao servidor e ao cadastro da segunda etapa.
      await user.getIdToken(true);
    } catch (error) {
      throw sessionError(error);
    }
    await Promise.all([...this.listeners].map((listener) => this.emit(user, listener)));
    return accountOf(user);
  }

  startAuthenticator(): Promise<AuthenticatorSetup> {
    this.starting ??= this.beginAuthenticator().catch((error: unknown) => {
      this.starting = null;
      throw error;
    });
    return this.starting;
  }

  private async beginAuthenticator(): Promise<AuthenticatorSetup> {
    const user = this.currentUser();
    try {
      const session = await multiFactor(user).getSession();
      if (useEmulators) {
        this.pendingEnrollment = { method: 'sms', session };
        return { method: 'sms' };
      }
      const secret = await TotpMultiFactorGenerator.generateSecret(session);
      this.pendingEnrollment = { method: 'totp', secret };
      return {
        method: 'totp',
        qrCodeUrl: secret.generateQrCodeUrl(user.email ?? '', TOTP_ISSUER),
        secretKey: secret.secretKey,
      };
    } catch (error) {
      throw sessionError(error);
    }
  }

  async sendEnrollmentCode(phoneNumber: string): Promise<void> {
    const pending = this.pendingEnrollment;
    if (pending?.method !== 'sms') throw new StaffSessionError('CODE_EXPIRED');
    const auth = getStaffAuth();
    try {
      pending.verificationId = await new PhoneAuthProvider(auth).verifyPhoneNumber(
        { phoneNumber, session: pending.session },
        this.recaptcha(auth)
      );
    } catch (error) {
      throw sessionError(error);
    }
  }

  async finishAuthenticator(code: string): Promise<void> {
    const pending = this.pendingEnrollment;
    if (!pending) {
      this.starting = null;
      throw new StaffSessionError('CODE_EXPIRED');
    }
    const user = this.currentUser();
    try {
      const assertion =
        pending.method === 'totp'
          ? TotpMultiFactorGenerator.assertionForEnrollment(pending.secret, code)
          : PhoneMultiFactorGenerator.assertion(
              PhoneAuthProvider.credential(pending.verificationId ?? '', code)
            );
      await multiFactor(user).enroll(assertion, pending.method);
      this.pendingEnrollment = null;
      this.starting = null;
    } catch (error) {
      const failure = sessionError(error);
      // Cadastro vencido: o próximo pedido começa outro, com segredo novo.
      if (failure.code === 'CODE_EXPIRED') {
        this.pendingEnrollment = null;
        this.starting = null;
      }
      throw failure;
    }
    await this.refresh();
  }

  async sendPasswordReset(email: string, locale: Locale): Promise<void> {
    const auth = getStaffAuth();
    auth.languageCode = locale;
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      // A resposta é a mesma para e-mail que não é da equipe (EN1b, §7.11).
      if (staffAuthErrorCode(error) === 'INVALID_CREDENTIALS') return;
      throw sessionError(error);
    }
  }

  async applyEmailVerification(link: StaffActionLink): Promise<void> {
    const auth = this.actionAuth(link);
    try {
      await applyActionCode(auth, link.code);
    } catch (error) {
      throw sessionError(error);
    }
    // A conta aberta neste navegador só é restaurada depois de carregar; relida, o primeiro acesso passa
    // ao app autenticador. Se reler falhar, o e-mail já está confirmado e o "Já confirmei" (CV3) relê.
    await auth.authStateReady();
    if (auth.currentUser) await this.refresh().catch(() => undefined);
  }

  async checkPasswordReset(link: StaffActionLink): Promise<string> {
    try {
      return await verifyPasswordResetCode(this.actionAuth(link), link.code);
    } catch (error) {
      throw sessionError(error);
    }
  }

  async confirmPasswordReset(link: StaffActionLink, password: string): Promise<void> {
    try {
      await confirmPasswordReset(this.actionAuth(link), link.code, password);
    } catch (error) {
      throw sessionError(error);
    }
  }

  async signOut(): Promise<void> {
    this.pendingSignIn = null;
    this.pendingEnrollment = null;
    this.starting = null;
    await signOut(getStaffAuth());
  }

  /**
   * O código do link vale só no locatário em que foi gerado; a instância já está no da equipe, então um
   * link de outro locatário é recusado antes de chegar ao Firebase.
   */
  private actionAuth(link: StaffActionLink): Auth {
    const auth = getStaffAuth();
    if (link.tenantId !== auth.tenantId) throw new StaffSessionError('LINK_WRONG_TENANT');
    return auth;
  }

  private currentUser(): User {
    const user = getStaffAuth().currentUser;
    if (!user) throw new StaffSessionError('UNAUTHENTICATED');
    return user;
  }

  private async emit(
    user: User | null,
    listener: (account: StaffAccount | null) => void
  ): Promise<void> {
    if (!user) {
      listener(null);
      return;
    }
    let account: StaffAccount | null;
    try {
      account = await accountOf(user);
    } catch {
      account = null;
    }
    // A conta é lida sem pressa: se a pessoa saiu (ou trocou) no meio, o aviso velho não reabre a sessão.
    if (!this.listeners.has(listener) || getStaffAuth().currentUser?.uid !== user.uid) return;
    listener(account);
  }

  /** Senha certa com a segunda etapa cadastrada: guarda o pedido e, no SMS, manda o código. */
  private async challengeFrom(auth: Auth, error: unknown): Promise<StaffSignInResult> {
    if ((error as { code?: unknown } | null)?.code !== 'auth/multi-factor-auth-required') {
      throw sessionError(error);
    }
    try {
      const resolver = getMultiFactorResolver(auth, error as MultiFactorError);
      const hint = resolver.hints[0];
      if (!hint) throw new StaffSessionError('MFA_REQUIRED');
      if (hint.factorId === TotpMultiFactorGenerator.FACTOR_ID) {
        this.pendingSignIn = { resolver, method: 'totp' };
        return { status: 'secondFactor', method: 'totp' };
      }
      const verificationId = await new PhoneAuthProvider(auth).verifyPhoneNumber(
        { multiFactorHint: hint, session: resolver.session },
        this.recaptcha(auth)
      );
      this.pendingSignIn = { resolver, method: 'sms', verificationId };
      return { status: 'secondFactor', method: 'sms' };
    } catch (challengeError) {
      throw sessionError(challengeError);
    }
  }

  /** O SDK pede um verificador mesmo com o emulador dispensando o reCAPTCHA (SMS só no emulador). */
  private recaptcha(auth: Auth): RecaptchaVerifier {
    if (!this.verifier) {
      const container = document.createElement('div');
      document.body.appendChild(container);
      this.verifier = new RecaptchaVerifier(auth, container, { size: 'invisible' });
    }
    return this.verifier;
  }
}
