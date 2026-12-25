import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  configured: vi.fn(),
  send: vi.fn(),
  issue: vi.fn(),
  withdraw: vi.fn(),
}));
vi.mock('../../../domain/notifications', async () => ({
  EmailRejectedError: (await import('../../../domain/notifications/errors/emailErrors'))
    .EmailRejectedError,
  isEmailConfiguredUseCase: m.configured,
  sendSignInCodeEmailUseCase: m.send,
}));
vi.mock('../../../domain/users', async () => ({
  SignInError: (await import('../../../domain/users/errors/signInError')).SignInError,
  issueSignInCodeUseCase: m.issue,
  withdrawSignInCodeUseCase: m.withdraw,
}));

import { EmailRejectedError } from '../../../domain/notifications';
import { requestSignInCodeApplicationUseCase } from './requestSignInCodeApplicationUseCase';

const INPUT = { email: 'ana@example.com', locale: 'fr' as const };

describe('requestSignInCodeApplicationUseCase', () => {
  beforeEach(() => {
    for (const mock of Object.values(m)) mock.mockReset();
    m.configured.mockReturnValue(true);
    m.issue.mockResolvedValue({
      requestId: 'p1',
      code: '481902',
      deviceToken: 'aparelho',
      expiresAt: 'depois',
    });
  });

  it('envia no idioma da tela e não devolve o código', async () => {
    expect(await requestSignInCodeApplicationUseCase(INPUT)).toEqual({
      deviceToken: 'aparelho',
      expiresAt: 'depois',
    });
    expect(m.send).toHaveBeenCalledWith({
      to: INPUT.email,
      code: '481902',
      locale: 'fr',
      requestId: 'p1',
    });
  });

  it('sem envio configurado, nem cria o código', async () => {
    m.configured.mockReturnValue(false);
    await expect(requestSignInCodeApplicationUseCase(INPUT)).rejects.toMatchObject({
      code: 'SIGN_IN_CODE_UNAVAILABLE',
    });
    expect(m.issue).not.toHaveBeenCalled();
  });

  it.each([
    [new EmailRejectedError(422), 'SIGN_IN_EMAIL_REJECTED'],
    [new Error('fora do ar'), 'SIGN_IN_CODE_UNAVAILABLE'],
  ])('e-mail que não saiu devolve o pedido: %s', async (failure, code) => {
    m.send.mockRejectedValue(failure);
    await expect(requestSignInCodeApplicationUseCase(INPUT)).rejects.toMatchObject({ code });
    expect(m.withdraw).toHaveBeenCalledWith(INPUT.email, 'p1');
  });
});
