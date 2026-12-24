import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ request: vi.fn(), enter: vi.fn() }));
vi.mock('../../../application/usecases/signIn/requestSignInCodeApplicationUseCase', () => ({
  requestSignInCodeApplicationUseCase: m.request,
}));
vi.mock('../../../domain/users', async () => ({
  SignInError: (await import('../../../domain/users/errors/signInError')).SignInError,
  enterWithSignInCodeUseCase: m.enter,
}));

import { SignInError } from '../../../domain/users';
import { SignInCodeController } from './signInCodeController';

const DEVICE = 'a'.repeat(43);

async function call(action: 'request' | 'confirm', body: unknown) {
  const res = {
    statusCode: 0,
    body: null as unknown,
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) {
      res.headers[name] = value;
    },
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(value: unknown) {
      res.body = value;
      return res;
    },
  };
  await SignInCodeController[action]({ body } as Request, res as unknown as Response);
  return res;
}

describe('SignInCodeController', () => {
  beforeEach(() => {
    m.request.mockReset().mockResolvedValue({ deviceToken: DEVICE, expiresAt: 'depois' });
    m.enter.mockReset();
  });

  it('pede com o e-mail em minúsculas e responde 201', async () => {
    const res = await call('request', { email: ' Ana@Example.com ', locale: 'en' });
    expect(res.statusCode).toBe(201);
    expect(m.request).toHaveBeenCalledWith({ email: 'ana@example.com', locale: 'en' });
  });

  it.each([
    ['request', { email: 'ana', locale: 'en' }],
    ['request', { email: 'ana@example.com', locale: 'es' }],
    ['request', { email: 'ana@example.com', locale: 'en', uid: 'outra' }],
    ['confirm', { email: 'ana@example.com', code: '12345', deviceToken: DEVICE }],
    ['confirm', { email: 'ana@example.com', code: '123456', deviceToken: 'curto' }],
    ['confirm', { email: 'ana@example.com', code: '123456', deviceToken: DEVICE, admin: true }],
  ] as const)('%s com corpo inválido: 400', async (action, body) => {
    const res = await call(action, body);
    expect(res.statusCode).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('código errado é resposta, com as tentativas que restam', async () => {
    m.enter.mockResolvedValue({ status: 'wrong', attemptsLeft: 3 });
    const res = await call('confirm', {
      email: 'ana@example.com',
      code: '123456',
      deviceToken: DEVICE,
    });
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ data: { status: 'wrong', attemptsLeft: 3 } });
    expect(res.headers['Cache-Control']).toBe('no-store');
  });

  it('limite e falha inesperada seguem o formato de erro, sem detalhe interno', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    m.request.mockRejectedValueOnce(new SignInError('SIGN_IN_CODE_LIMIT'));
    const body = { email: 'ana@example.com', locale: 'pt-BR' };
    expect(await call('request', body)).toMatchObject({
      statusCode: 429,
      body: { error: { code: 'SIGN_IN_CODE_LIMIT' } },
    });
    m.request.mockRejectedValueOnce(new Error('detalhe do Firestore'));
    const res = await call('request', body);
    expect(res.statusCode).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('Firestore');
  });
});
