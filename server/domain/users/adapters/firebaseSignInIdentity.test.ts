import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  getUserByEmail: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  revokeRefreshTokens: vi.fn(),
  createCustomToken: vi.fn(),
}));
vi.mock('../../../infrastructure/firebase/adminClient', () => ({ adminAuth: auth }));

import { FirebaseSignInIdentity } from './firebaseSignInIdentity';

const EMAIL = 'ana@example.com';
const user = (extra: object = {}) => ({
  uid: 'ana',
  emailVerified: true,
  disabled: false,
  providerData: [{ providerId: 'password' }],
  ...extra,
});
const failure = (code: string) => Object.assign(new Error(code), { code });

describe('FirebaseSignInIdentity', () => {
  const identity = new FirebaseSignInIdentity();

  beforeEach(() => {
    for (const mock of Object.values(auth)) mock.mockReset();
    auth.createCustomToken.mockResolvedValue('token');
  });

  it('conta com e-mail confirmado: entra e a senha continua valendo', async () => {
    auth.getUserByEmail.mockResolvedValue(user());
    expect(await identity.enter(EMAIL)).toEqual({
      token: 'token',
      created: false,
      passwordRemoved: false,
    });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it('quem nunca entrou ganha a conta com o e-mail confirmado', async () => {
    auth.getUserByEmail.mockRejectedValue(failure('auth/user-not-found'));
    auth.createUser.mockResolvedValue(user({ providerData: [] }));
    expect(await identity.enter(EMAIL)).toMatchObject({ created: true });
    expect(auth.createUser).toHaveBeenCalledWith({ email: EMAIL, emailVerified: true });
  });

  it('dois aparelhos ao mesmo tempo: o segundo entra na conta que acabou de nascer', async () => {
    auth.getUserByEmail
      .mockRejectedValueOnce(failure('auth/user-not-found'))
      .mockResolvedValueOnce(user());
    auth.createUser.mockRejectedValue(failure('auth/email-already-exists'));
    expect(await identity.enter(EMAIL)).toMatchObject({ created: false, token: 'token' });
  });

  it('e-mail nunca confirmado: confirma, apaga a senha antiga e encerra as sessões', async () => {
    auth.getUserByEmail.mockResolvedValue(user({ emailVerified: false }));
    expect(await identity.enter(EMAIL)).toMatchObject({ passwordRemoved: true });
    const [uid, update] = auth.updateUser.mock.calls[0] ?? [];
    expect(uid).toBe('ana');
    expect(update.emailVerified).toBe(true);
    expect(update.password.length).toBeGreaterThanOrEqual(43);
    expect(auth.revokeRefreshTokens).toHaveBeenCalledWith('ana');
    expect(auth.revokeRefreshTokens.mock.invocationCallOrder[0]).toBeLessThan(
      auth.createCustomToken.mock.invocationCallOrder[0] ?? 0
    );
  });

  it.each([
    ['equipe', { customClaims: { admin: true } }, 'SIGN_IN_NOT_ALLOWED'],
    ['desativada', { disabled: true }, 'ACCOUNT_DISABLED'],
  ])('conta %s não entra, nem é alterada', async (_, extra, code) => {
    auth.getUserByEmail.mockResolvedValue(user({ emailVerified: false, ...extra }));
    await expect(identity.enter(EMAIL)).rejects.toMatchObject({ code, status: 403 });
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(auth.createCustomToken).not.toHaveBeenCalled();
  });
});
