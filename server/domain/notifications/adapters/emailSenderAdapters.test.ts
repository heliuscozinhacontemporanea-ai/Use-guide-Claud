import { mkdtemp, readdir, readFile } from 'fs/promises';
import os from 'os';
import path from 'path';
import { describe, expect, it, vi } from 'vitest';
import type { EmailMessage } from '../types/emailTypes';
import { LocalFileEmailSenderAdapter } from './localFileEmailSenderAdapter';
import { ResendEmailSenderAdapter } from './resendEmailSenderAdapter';

const MESSAGE: EmailMessage = {
  sender: 'signIn',
  to: 'x@example.com',
  subject: 'Assunto',
  html: '<p>oi</p>',
  text: 'oi',
  idempotencyKey: 'sign_in_1',
};
const answer = (status: number) =>
  vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status }));

describe('ResendEmailSenderAdapter', () => {
  it('envia do endereço certo, com chave de repetição e tempo limite', async () => {
    const request = answer(200);
    await new ResendEmailSenderAdapter({ RESEND_API_KEY: 'chave-de-teste' }, request).send(MESSAGE);
    const [url, init] = request.mock.calls[0] ?? [];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init?.headers).toMatchObject({ 'Idempotency-Key': 'sign_in_1' });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(String(init?.body))).toMatchObject({
      from: 'Use Guide <entrar@useguide.com.br>',
      to: ['x@example.com'],
      reply_to: 'ajuda@useguide.com.br',
    });
  });

  it.each([
    [401, 'EMAIL_UNAVAILABLE'],
    [403, 'EMAIL_UNAVAILABLE'],
    [422, 'EMAIL_REJECTED'],
    [429, 'EMAIL_UNAVAILABLE'],
    [500, 'EMAIL_UNAVAILABLE'],
  ])('resposta %i vira %s', async (status, code) => {
    const adapter = new ResendEmailSenderAdapter({ RESEND_API_KEY: 'k' }, answer(status));
    await expect(adapter.send(MESSAGE)).rejects.toMatchObject({ code });
  });

  it('sem chave ou sem rede: indisponível, sem derrubar o processo', async () => {
    const offline = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));
    expect(new ResendEmailSenderAdapter({}, offline).isConfigured()).toBe(false);
    for (const env of [{}, { RESEND_API_KEY: 'k' }]) {
      await expect(new ResendEmailSenderAdapter(env, offline).send(MESSAGE)).rejects.toMatchObject({
        code: 'EMAIL_UNAVAILABLE',
      });
    }
  });
});

describe('LocalFileEmailSenderAdapter', () => {
  it('grava o e-mail na pasta e recusa funcionar em produção', async () => {
    const folder = await mkdtemp(path.join(os.tmpdir(), 'emails-'));
    await new LocalFileEmailSenderAdapter({ EMAIL_DEV_DIR: folder }).send(MESSAGE);
    const files = await readdir(folder);
    expect(files).toHaveLength(2);
    const json = files.find((file) => file.endsWith('.json')) ?? '';
    expect(JSON.parse(await readFile(path.join(folder, json), 'utf8'))).toMatchObject({
      to: 'x@example.com',
      subject: 'Assunto',
    });
    const production = new LocalFileEmailSenderAdapter({
      EMAIL_DEV_DIR: folder,
      NODE_ENV: 'production',
    });
    expect(production.isConfigured()).toBe(false);
    await expect(production.send(MESSAGE)).rejects.toMatchObject({ code: 'EMAIL_UNAVAILABLE' });
  });
});
