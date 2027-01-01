import * as firebaseAuth from 'firebase/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getFirebaseAuth } from '../../../shared/infrastructure/firebase/firebaseAuth';
import { authActionContinueUrl, FirebaseAuthAdapter } from './firebaseAuthAdapter';

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithCustomToken: vi.fn(),
  GoogleAuthProvider: Object.assign(vi.fn(), { PROVIDER_ID: 'google.com' }),
  signOut: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  verifyPasswordResetCode: vi.fn(),
  confirmPasswordReset: vi.fn(),
  onAuthStateChanged: vi.fn(),
  reauthenticateWithCredential: vi.fn(),
  reauthenticateWithPopup: vi.fn(),
  EmailAuthProvider: {
    credential: vi.fn(),
    PROVIDER_ID: 'password',
  },
  updatePassword: vi.fn(),
  sendEmailVerification: vi.fn(),
  applyActionCode: vi.fn(),
}));

vi.mock('../../../shared/infrastructure/firebase/firebaseAuth', () => {
  const auth = {
    currentUser: {
      uid: 'user-123',
      getIdToken: vi.fn().mockResolvedValue('id-token-xyz'),
      getIdTokenResult: vi.fn().mockResolvedValue({ claims: {} }),
      providerData: [{ providerId: 'password' }],
    },
  };
  return { getFirebaseAuth: () => auth, googleProvider: {} };
});

describe('FirebaseAuthAdapter', () => {
  let adapter: FirebaseAuthAdapter;

  beforeEach(() => {
    vi.clearAllMocks();
    adapter = new FirebaseAuthAdapter();
  });

  it('loginWithEmail com credenciais válidas', async () => {
    const mockUserCredential = {
      user: {
        uid: 'user-123',
        email: 'test@example.com',
        displayName: 'John Doe',
        getIdToken: vi.fn().mockResolvedValue('token-abc'),
        getIdTokenResult: vi.fn().mockResolvedValue({ claims: {} }),
      },
    };
    vi.mocked(firebaseAuth.signInWithEmailAndPassword).mockResolvedValueOnce(
      mockUserCredential as never
    );

    const session = await adapter.loginWithEmail('test@example.com', 'password123');
    expect(firebaseAuth.signInWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      'test@example.com',
      'password123'
    );
    expect(session.uid).toBe('user-123');
    expect(session.email).toBe('test@example.com');
  });

  it('logout encerra sessão no Firebase', async () => {
    vi.mocked(firebaseAuth.signOut).mockResolvedValueOnce();
    await adapter.logout();
    expect(firebaseAuth.signOut).toHaveBeenCalledTimes(1);
  });

  it('getIdToken retorna o ID token do usuário autenticado', async () => {
    const token = await adapter.getIdToken(true);
    expect(token).toBe('id-token-xyz');
  });

  it('resetPassword dispara envio de e-mail de recuperação', async () => {
    vi.mocked(firebaseAuth.sendPasswordResetEmail).mockResolvedValueOnce();
    await adapter.resetPassword('user@example.com');
    expect(firebaseAuth.sendPasswordResetEmail).toHaveBeenCalledWith(
      expect.anything(),
      'user@example.com',
      expect.any(Object)
    );
  });

  it('loginWithSocialGoogle propaga erro quando popup é cancelado pelo usuário', async () => {
    const cancelError = Object.assign(new Error('Popup closed'), { code: '' });
    cancelError.code = 'auth/popup-closed-by-user';
    vi.mocked(firebaseAuth.signInWithPopup).mockRejectedValueOnce(cancelError);

    await expect(adapter.loginWithSocialGoogle()).rejects.toThrow('Popup closed');
  });

  it('loginWithSocialGoogle propaga erro de popup bloqueado sem tentar redirecionamento', async () => {
    const blockedError = Object.assign(new Error('Popup blocked'), { code: '' });
    blockedError.code = 'auth/popup-blocked';
    vi.mocked(firebaseAuth.signInWithPopup).mockRejectedValueOnce(blockedError);

    await expect(adapter.loginWithSocialGoogle()).rejects.toThrow('Popup blocked');
  });

  it('loginWithSocialGoogle propaga auth/unauthorized-domain sem tentar alterar config', async () => {
    const domainError = Object.assign(new Error('Domain not authorized'), { code: '' });
    domainError.code = 'auth/unauthorized-domain';
    vi.mocked(firebaseAuth.signInWithPopup).mockRejectedValueOnce(domainError);

    await expect(adapter.loginWithSocialGoogle()).rejects.toMatchObject({
      code: 'auth/unauthorized-domain',
    });
  });

  it('verifyResetCode verifica código válido com sucesso', async () => {
    vi.mocked(firebaseAuth.verifyPasswordResetCode).mockResolvedValueOnce('user@example.com');
    const email = await adapter.verifyResetCode('valid-oob-code');
    expect(email).toBe('user@example.com');
  });

  it('verifyResetCode propaga erro se código for inválido ou expirado', async () => {
    const invalidError = Object.assign(new Error('Invalid code'), { code: '' });
    invalidError.code = 'auth/invalid-action-code';
    vi.mocked(firebaseAuth.verifyPasswordResetCode).mockRejectedValueOnce(invalidError);

    await expect(adapter.verifyResetCode('invalid-code')).rejects.toThrow('Invalid code');
  });

  it('reauthenticate executa reautenticação com senha', async () => {
    vi.mocked(firebaseAuth.EmailAuthProvider.credential).mockReturnValueOnce({} as never);
    vi.mocked(firebaseAuth.reauthenticateWithCredential).mockResolvedValueOnce({} as never);
    await adapter.reauthenticate('user@example.com', 'password123');
    expect(firebaseAuth.reauthenticateWithCredential).toHaveBeenCalled();
  });

  it('reauthenticateWithGoogle dispara popup com googleProvider', async () => {
    vi.mocked(firebaseAuth.reauthenticateWithPopup).mockResolvedValueOnce({} as never);
    await adapter.reauthenticateWithGoogle();
    expect(firebaseAuth.reauthenticateWithPopup).toHaveBeenCalled();
  });

  it('forma de entrar: senha, Google ou, sem os dois, o código por e-mail', () => {
    const { currentUser } = getFirebaseAuth() as unknown as {
      currentUser: { providerData: Array<{ providerId: string }> };
    };
    const saved = currentUser.providerData;
    expect(adapter.signInMethod()).toBe('password');
    currentUser.providerData = [{ providerId: 'google.com' }];
    expect(adapter.signInMethod()).toBe('google');
    currentUser.providerData = [];
    expect(adapter.signInMethod()).toBe('code');
    currentUser.providerData = saved;
  });

  it('abre a sessão com o token do servidor, com o papel das claims', async () => {
    vi.mocked(firebaseAuth.signInWithCustomToken).mockResolvedValueOnce({
      user: {
        uid: 'ana',
        email: 'ana@example.com',
        emailVerified: true,
        getIdTokenResult: vi.fn().mockResolvedValue({ claims: {} }),
      },
    } as never);
    expect(await adapter.loginWithToken('token')).toMatchObject({ uid: 'ana', role: 'user' });
    expect(firebaseAuth.signInWithCustomToken).toHaveBeenCalledWith(expect.anything(), 'token');
  });

  it('changePassword atualiza a senha do usuário autenticado', async () => {
    vi.mocked(firebaseAuth.updatePassword).mockResolvedValueOnce();
    await adapter.changePassword('newPass123!');
    expect(firebaseAuth.updatePassword).toHaveBeenCalledWith(expect.anything(), 'newPass123!');
  });

  it('envia o link de confirmação no idioma ativo', async () => {
    vi.mocked(firebaseAuth.sendEmailVerification).mockResolvedValueOnce();
    await adapter.sendEmailVerification('fr');
    expect(firebaseAuth.sendEmailVerification).toHaveBeenCalledWith(expect.anything(), {
      url: authActionContinueUrl(window.location.hostname, window.location.origin),
    });
  });

  it('volta sempre para o site oficial, exceto no teste local (D22)', () => {
    expect(
      authActionContinueUrl(
        'use-guide-123.us-east1.run.app',
        'https://use-guide-123.us-east1.run.app'
      )
    ).toBe('https://useguide.com.br');
    expect(authActionContinueUrl('useguide.com.br', 'https://useguide.com.br')).toBe(
      'https://useguide.com.br'
    );
    expect(authActionContinueUrl('localhost', 'http://localhost:3000')).toBe(
      'http://localhost:3000'
    );
  });

  it('traduz o limite de envios do Firebase para TOO_MANY_REQUESTS', async () => {
    vi.mocked(firebaseAuth.sendEmailVerification).mockRejectedValueOnce({
      code: 'auth/too-many-requests',
    });
    await expect(adapter.sendEmailVerification('pt-BR')).rejects.toThrow('TOO_MANY_REQUESTS');
  });
});
