import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StaffAccount } from '../types/staffSession';

type FakeUser = {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  providerData: Array<{ providerId: string }>;
  reload: ReturnType<typeof vi.fn>;
  getIdToken: ReturnType<typeof vi.fn>;
  getIdTokenResult: ReturnType<typeof vi.fn>;
};

const sdk = vi.hoisted(() => {
  const authError = (code: string) => Object.assign(new Error(code), { code });
  const fake = {
    auth: {
      currentUser: null as unknown,
      languageCode: null as string | null,
      tenantId: 'equipe-test' as string | null,
      authStateReady: async () => undefined,
    },
    emulators: false,
    calls: [] as string[],
    tokenListener: null as ((user: unknown) => void) | null,
    mfa: {
      enrolledFactors: [] as unknown[],
      getSession: vi.fn(async () => ({ session: 'mfa' })),
      enroll: vi.fn(async () => undefined),
    },
    secret: { secretKey: 'JBSWY3DPEHPK3PXP', generateQrCodeUrl: vi.fn(() => 'otpauth://x') },
  };
  return {
    fake,
    authError,
    updatePassword: vi.fn(async () => {
      fake.calls.push('updatePassword');
    }),
    reauthenticateWithCredential: vi.fn(async () => {
      fake.calls.push('reauthenticate');
    }),
    sendEmailVerification: vi.fn(async () => {
      fake.calls.push(`sendEmailVerification:${fake.auth.languageCode}`);
    }),
    sendPasswordResetEmail: vi.fn(async (_auth: unknown, email: string) => {
      fake.calls.push(`sendPasswordReset:${fake.auth.languageCode}:${email}`);
    }),
    signInWithEmailAndPassword: vi.fn(async () => undefined),
    signInWithCustomToken: vi.fn(async () => undefined),
    signOut: vi.fn(async () => undefined),
    getMultiFactorResolver: vi.fn(),
    onIdTokenChanged: vi.fn((_auth: unknown, listener: (user: unknown) => void) => {
      fake.tokenListener = listener;
      return vi.fn();
    }),
    totp: {
      FACTOR_ID: 'totp',
      generateSecret: vi.fn(async () => fake.secret),
      assertionForSignIn: vi.fn((uid: string, code: string) => ({ uid, code })),
      assertionForEnrollment: vi.fn((_secret: unknown, code: string) => ({ code })),
    },
    verifyPhoneNumber: vi.fn(async () => 'verification-1'),
    applyActionCode: vi.fn(async (_auth: unknown, code: string) => {
      fake.calls.push(`applyActionCode:${code}`);
    }),
    verifyPasswordResetCode: vi.fn(async () => 'lia@useguide.test'),
    confirmPasswordReset: vi.fn(async (_auth: unknown, code: string, password: string) => {
      fake.calls.push(`confirmPasswordReset:${code}:${password}`);
    }),
  };
});

vi.mock('firebase/auth', () => ({
  applyActionCode: sdk.applyActionCode,
  confirmPasswordReset: sdk.confirmPasswordReset,
  verifyPasswordResetCode: sdk.verifyPasswordResetCode,
  EmailAuthProvider: {
    credential: (email: string, password: string) => ({ email, password }),
  },
  PhoneAuthProvider: class {
    static credential = (verificationId: string, code: string) => ({ verificationId, code });
    verifyPhoneNumber = sdk.verifyPhoneNumber;
  },
  PhoneMultiFactorGenerator: { assertion: (credential: unknown) => ({ phone: credential }) },
  RecaptchaVerifier: class {},
  TotpMultiFactorGenerator: sdk.totp,
  getMultiFactorResolver: sdk.getMultiFactorResolver,
  multiFactor: () => sdk.fake.mfa,
  onIdTokenChanged: sdk.onIdTokenChanged,
  reauthenticateWithCredential: sdk.reauthenticateWithCredential,
  sendEmailVerification: sdk.sendEmailVerification,
  sendPasswordResetEmail: sdk.sendPasswordResetEmail,
  signInWithCustomToken: sdk.signInWithCustomToken,
  signInWithEmailAndPassword: sdk.signInWithEmailAndPassword,
  signOut: sdk.signOut,
  updatePassword: sdk.updatePassword,
}));
vi.mock('../../../shared/infrastructure/firebase/staffFirebaseAuth', () => ({
  getStaffAuth: () => sdk.fake.auth,
}));
vi.mock('../../../shared/infrastructure/firebase/emulators', () => ({
  get useEmulators() {
    return sdk.fake.emulators;
  },
}));

const { FirebaseStaffSession } = await import('./firebaseStaffSession');

function fakeUser(changes: Partial<FakeUser> = {}): FakeUser {
  return {
    uid: 'staff-lia',
    email: 'lia@useguide.test',
    emailVerified: true,
    providerData: [{ providerId: 'password' }],
    reload: vi.fn(async () => undefined),
    getIdToken: vi.fn(async () => 'id-token'),
    getIdTokenResult: vi.fn(async () => ({ signInSecondFactor: 'totp' })),
    ...changes,
  };
}

const rejectsWith = (promise: Promise<unknown>, code: string) =>
  expect(promise).rejects.toMatchObject({ name: 'StaffSessionError', code });

describe('FirebaseStaffSession', () => {
  let session: InstanceType<typeof FirebaseStaffSession>;

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(sdk.fake, { emulators: false, tokenListener: null, calls: [] });
    sdk.fake.auth = {
      currentUser: fakeUser(),
      languageCode: null,
      tenantId: 'equipe-test',
      authStateReady: async () => undefined,
    };
    sdk.fake.mfa.enrolledFactors = [];
    session = new FirebaseStaffSession();
  });

  describe('criar a senha', () => {
    it('entra de novo com a senha nova logo depois de trocá-la, e relê o token', async () => {
      const user = sdk.fake.auth.currentUser as FakeUser;
      await session.createPassword('senha-boa-de-2026');
      expect(sdk.fake.calls).toEqual(['updatePassword', 'reauthenticate']);
      expect(sdk.reauthenticateWithCredential).toHaveBeenCalledWith(user, {
        email: 'lia@useguide.test',
        password: 'senha-boa-de-2026',
      });
      expect(user.reload).toHaveBeenCalled();
      expect(user.getIdToken).toHaveBeenCalledWith(true);
    });

    it('entrada antiga demais: UNAUTHENTICATED, sem tentar entrar de novo', async () => {
      sdk.updatePassword.mockRejectedValueOnce(sdk.authError('auth/requires-recent-login'));
      await rejectsWith(session.createPassword('senha-boa-de-2026'), 'UNAUTHENTICATED');
      expect(sdk.reauthenticateWithCredential).not.toHaveBeenCalled();
    });

    it('sem ninguém dentro: UNAUTHENTICATED', async () => {
      sdk.fake.auth.currentUser = null;
      await rejectsWith(session.createPassword('senha-boa-de-2026'), 'UNAUTHENTICATED');
    });
  });

  describe('e-mails no idioma de quem pede (§12.5)', () => {
    it('o link de confirmação sai no idioma dado', async () => {
      await session.sendEmailVerification('fr');
      expect(sdk.fake.calls).toEqual(['sendEmailVerification:fr']);
    });

    it('o link da senha sai no idioma dado, com o e-mail sem espaços', async () => {
      await session.sendPasswordReset('  lia@useguide.test ', 'en');
      expect(sdk.fake.calls).toEqual(['sendPasswordReset:en:lia@useguide.test']);
    });

    it('e-mail que não é da equipe tem a mesma resposta (EN1b)', async () => {
      sdk.sendPasswordResetEmail.mockRejectedValueOnce(sdk.authError('auth/user-not-found'));
      await expect(session.sendPasswordReset('x@y.test', 'pt-BR')).resolves.toBeUndefined();
    });

    it('sem internet, o pedido da senha falha com NETWORK', async () => {
      sdk.sendPasswordResetEmail.mockRejectedValueOnce(
        sdk.authError('auth/network-request-failed')
      );
      await rejectsWith(session.sendPasswordReset('lia@useguide.test', 'pt-BR'), 'NETWORK');
    });
  });

  describe('observar a conta', () => {
    it('descreve a conta a partir do usuário e do token', async () => {
      const seen: Array<StaffAccount | null> = [];
      session.observe((account) => seen.push(account));
      sdk.fake.mfa.enrolledFactors = [{ uid: 'f1' }];
      sdk.fake.tokenListener?.(sdk.fake.auth.currentUser);
      await vi.waitFor(() => expect(seen).toHaveLength(1));
      expect(seen[0]).toEqual({
        uid: 'staff-lia',
        email: 'lia@useguide.test',
        emailVerified: true,
        hasPassword: true,
        secondFactorEnrolled: true,
        signedInWithSecondFactor: true,
      });
    });

    it('sem usuário, avisa null', () => {
      const seen: Array<StaffAccount | null> = [];
      session.observe((account) => seen.push(account));
      sdk.fake.tokenListener?.(null);
      expect(seen).toEqual([null]);
    });

    it('a conta lida depois de sair não reabre a sessão', async () => {
      const user = sdk.fake.auth.currentUser as FakeUser;
      let release: (() => void) | undefined;
      user.getIdTokenResult.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            release = () => resolve({ signInSecondFactor: 'totp' });
          })
      );
      const seen: Array<StaffAccount | null> = [];
      session.observe((account) => seen.push(account));
      sdk.fake.tokenListener?.(user);
      sdk.fake.auth.currentUser = null;
      release?.();
      await Promise.resolve();
      await Promise.resolve();
      expect(seen).toEqual([]);
    });

    it('quem parou de observar não recebe a conta que ainda estava sendo lida', async () => {
      const user = sdk.fake.auth.currentUser as FakeUser;
      let release: (() => void) | undefined;
      user.getIdTokenResult.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            release = () => resolve({ signInSecondFactor: 'totp' });
          })
      );
      const seen: Array<StaffAccount | null> = [];
      const stop = session.observe((account) => seen.push(account));
      sdk.fake.tokenListener?.(user);
      stop();
      release?.();
      await Promise.resolve();
      await Promise.resolve();
      expect(seen).toEqual([]);
    });
  });

  describe('cadastro da segunda etapa', () => {
    it('em produção, app autenticador: um cadastro só para pedidos ao mesmo tempo', async () => {
      const [first, second] = await Promise.all([
        session.startAuthenticator(),
        session.startAuthenticator(),
      ]);
      expect(first).toEqual({
        method: 'totp',
        qrCodeUrl: 'otpauth://x',
        secretKey: 'JBSWY3DPEHPK3PXP',
      });
      expect(second).toBe(first);
      expect(sdk.fake.mfa.getSession).toHaveBeenCalledTimes(1);
      expect(sdk.fake.secret.generateQrCodeUrl).toHaveBeenCalledWith(
        'lia@useguide.test',
        'Use Guide'
      );
    });

    it('no emulador, SMS: manda o código para o celular e ativa com ele', async () => {
      sdk.fake.emulators = true;
      await expect(session.startAuthenticator()).resolves.toEqual({ method: 'sms' });
      await session.sendEnrollmentCode('+5588999990001');
      await session.finishAuthenticator('123456');
      expect(sdk.fake.mfa.enroll).toHaveBeenCalledWith(
        { phone: { verificationId: 'verification-1', code: '123456' } },
        'sms'
      );
      expect(sdk.totp.generateSecret).not.toHaveBeenCalled();
    });

    it('falha ao começar: o próximo pedido tenta de novo', async () => {
      sdk.fake.mfa.getSession.mockRejectedValueOnce(sdk.authError('auth/network-request-failed'));
      await rejectsWith(session.startAuthenticator(), 'NETWORK');
      await session.startAuthenticator();
      expect(sdk.fake.mfa.getSession).toHaveBeenCalledTimes(2);
    });

    it('código vencido: o próximo pedido começa outro cadastro', async () => {
      await session.startAuthenticator();
      sdk.fake.mfa.enroll.mockRejectedValueOnce(sdk.authError('auth/code-expired'));
      await rejectsWith(session.finishAuthenticator('123456'), 'CODE_EXPIRED');
      await session.startAuthenticator();
      expect(sdk.fake.mfa.getSession).toHaveBeenCalledTimes(2);
    });

    it('código errado: o mesmo cadastro continua valendo', async () => {
      const setup = await session.startAuthenticator();
      sdk.fake.mfa.enroll.mockRejectedValueOnce(sdk.authError('auth/invalid-verification-code'));
      await rejectsWith(session.finishAuthenticator('000000'), 'INVALID_CODE');
      await expect(session.startAuthenticator()).resolves.toBe(setup);
      expect(sdk.fake.mfa.getSession).toHaveBeenCalledTimes(1);
    });

    it('ativar sem cadastro começado: CODE_EXPIRED', async () => {
      await rejectsWith(session.finishAuthenticator('123456'), 'CODE_EXPIRED');
    });

    it('ativado, o token é relido para levar a segunda etapa', async () => {
      const user = sdk.fake.auth.currentUser as FakeUser;
      await session.startAuthenticator();
      await session.finishAuthenticator('123456');
      expect(sdk.fake.mfa.enroll).toHaveBeenCalledWith({ code: '123456' }, 'totp');
      expect(user.getIdToken).toHaveBeenCalledWith(true);
    });
  });

  describe('entrar', () => {
    const mfaRequired = () => sdk.authError('auth/multi-factor-auth-required');

    it('senha certa sem segunda etapa: dentro', async () => {
      await expect(session.signIn(' lia@useguide.test ', 'senha')).resolves.toEqual({
        status: 'signedIn',
      });
      expect(sdk.signInWithEmailAndPassword).toHaveBeenCalledWith(
        sdk.fake.auth,
        'lia@useguide.test',
        'senha'
      );
    });

    it('senha errada: INVALID_CREDENTIALS', async () => {
      sdk.signInWithEmailAndPassword.mockRejectedValueOnce(
        sdk.authError('auth/invalid-credential')
      );
      await rejectsWith(session.signIn('lia@useguide.test', 'errada'), 'INVALID_CREDENTIALS');
    });

    it('com o app autenticador: pede o código e confirma com ele', async () => {
      const resolver = {
        hints: [{ uid: 'factor-1', factorId: 'totp' }],
        session: {},
        resolveSignIn: vi.fn(async () => undefined),
      };
      sdk.getMultiFactorResolver.mockReturnValueOnce(resolver);
      sdk.signInWithEmailAndPassword.mockRejectedValueOnce(mfaRequired());
      await expect(session.signIn('lia@useguide.test', 'senha')).resolves.toEqual({
        status: 'secondFactor',
        method: 'totp',
      });
      await session.confirmSecondFactor('123456');
      expect(resolver.resolveSignIn).toHaveBeenCalledWith({ uid: 'factor-1', code: '123456' });
      // O pedido foi usado: confirmar de novo não reaproveita a mesma entrada.
      await rejectsWith(session.confirmSecondFactor('123456'), 'CODE_EXPIRED');
    });

    it('com SMS: manda o código antes de pedir', async () => {
      const resolver = {
        hints: [{ uid: 'factor-1', factorId: 'phone' }],
        session: {},
        resolveSignIn: vi.fn(async () => undefined),
      };
      sdk.getMultiFactorResolver.mockReturnValueOnce(resolver);
      sdk.signInWithEmailAndPassword.mockRejectedValueOnce(mfaRequired());
      await expect(session.signIn('lia@useguide.test', 'senha')).resolves.toEqual({
        status: 'secondFactor',
        method: 'sms',
      });
      expect(sdk.verifyPhoneNumber).toHaveBeenCalledTimes(1);
      await session.confirmSecondFactor('654321');
      expect(resolver.resolveSignIn).toHaveBeenCalledWith({
        phone: { verificationId: 'verification-1', code: '654321' },
      });
    });

    it('confirmar sem pedido aberto: CODE_EXPIRED', async () => {
      await rejectsWith(session.confirmSecondFactor('123456'), 'CODE_EXPIRED');
    });

    it('sair descarta o pedido de código aberto', async () => {
      sdk.getMultiFactorResolver.mockReturnValueOnce({
        hints: [{ uid: 'factor-1', factorId: 'totp' }],
        session: {},
        resolveSignIn: vi.fn(),
      });
      sdk.signInWithEmailAndPassword.mockRejectedValueOnce(mfaRequired());
      await session.signIn('lia@useguide.test', 'senha');
      await session.signOut();
      expect(sdk.signOut).toHaveBeenCalledWith(sdk.fake.auth);
      await rejectsWith(session.confirmSecondFactor('123456'), 'CODE_EXPIRED');
    });
  });

  describe('links de e-mail na página de ação (CA1, CA2)', () => {
    const link = { code: 'oob-1', tenantId: 'equipe-test' };

    it('confirma o e-mail e relê a conta aberta neste navegador', async () => {
      const user = sdk.fake.auth.currentUser as FakeUser;
      await session.applyEmailVerification(link);
      expect(sdk.fake.calls).toEqual(['applyActionCode:oob-1']);
      expect(user.reload).toHaveBeenCalled();
      expect(user.getIdToken).toHaveBeenCalledWith(true);
    });

    it('espera a conta guardada carregar antes de decidir se relê', async () => {
      const user = fakeUser();
      sdk.fake.auth.currentUser = null;
      sdk.fake.auth.authStateReady = async () => {
        sdk.fake.auth.currentUser = user;
      };
      await session.applyEmailVerification(link);
      expect(user.reload).toHaveBeenCalled();
    });

    it('sem conta aberta, só confirma', async () => {
      sdk.fake.auth.currentUser = null;
      await session.applyEmailVerification(link);
      expect(sdk.fake.calls).toEqual(['applyActionCode:oob-1']);
    });

    it('confirmado, mas sem conseguir reler: não falha (o CV3 relê depois)', async () => {
      const user = sdk.fake.auth.currentUser as FakeUser;
      user.reload.mockRejectedValueOnce(sdk.authError('auth/network-request-failed'));
      await expect(session.applyEmailVerification(link)).resolves.toBeUndefined();
    });

    it('link de outro locatário ou sem locatário: recusado sem chamar o Firebase', async () => {
      await rejectsWith(
        session.applyEmailVerification({ code: 'oob-1', tenantId: 'outro' }),
        'LINK_WRONG_TENANT'
      );
      await rejectsWith(
        session.checkPasswordReset({ code: 'oob-1', tenantId: null }),
        'LINK_WRONG_TENANT'
      );
      await rejectsWith(
        session.confirmPasswordReset({ code: 'oob-1', tenantId: 'outro' }, 'senha-boa-de-2026'),
        'LINK_WRONG_TENANT'
      );
      expect(sdk.applyActionCode).not.toHaveBeenCalled();
      expect(sdk.verifyPasswordResetCode).not.toHaveBeenCalled();
      expect(sdk.confirmPasswordReset).not.toHaveBeenCalled();
    });

    it('link usado ou vencido: LINK_INVALID', async () => {
      sdk.applyActionCode.mockRejectedValueOnce(sdk.authError('auth/invalid-action-code'));
      await rejectsWith(session.applyEmailVerification(link), 'LINK_INVALID');
      sdk.verifyPasswordResetCode.mockRejectedValueOnce(sdk.authError('auth/expired-action-code'));
      await rejectsWith(session.checkPasswordReset(link), 'LINK_INVALID');
    });

    it('confere o link da senha, devolve o e-mail e grava a senha nova', async () => {
      await expect(session.checkPasswordReset(link)).resolves.toBe('lia@useguide.test');
      await session.confirmPasswordReset(link, 'senha-boa-de-2026');
      expect(sdk.fake.calls).toEqual(['confirmPasswordReset:oob-1:senha-boa-de-2026']);
    });

    it('senha fora da política do locatário: WEAK_PASSWORD', async () => {
      sdk.confirmPasswordReset.mockRejectedValueOnce(
        sdk.authError('auth/password-does-not-meet-requirements')
      );
      await rejectsWith(session.confirmPasswordReset(link, 'curta'), 'WEAK_PASSWORD');
    });
  });
});
