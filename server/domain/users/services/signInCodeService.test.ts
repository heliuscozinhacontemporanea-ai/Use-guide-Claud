import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SignInCodeStorePort } from '../ports/signInPorts';
import type { SignInCodeRecord } from '../types/signInCode';
import { SignInCodeSigner } from '../utils/signInCodeSigner';
import { SignInCodeService } from './signInCodeService';

const EMAIL = 'ana@example.com';
const MINUTE = 60_000;

describe('SignInCodeService (AGENTS.md §7.7)', () => {
  let records: Map<string, SignInCodeRecord>;
  let now: number;
  let service: SignInCodeService;
  const enter = vi.fn();
  const store: SignInCodeStorePort = {
    update: async (id, change) => {
      const { next, result } = change(records.get(id) ?? null);
      records.set(id, next);
      return result;
    },
  };

  beforeEach(() => {
    records = new Map();
    now = Date.parse('2026-12-24T12:00:00.000Z');
    enter.mockReset().mockResolvedValue({ token: 't', created: true, passwordRemoved: false });
    let id = 0;
    service = new SignInCodeService(
      store,
      { enter },
      new SignInCodeSigner({ SIGN_IN_CODE_SECRET: 'x'.repeat(32) }),
      () => `pedido-${++id}`,
      () => now
    );
  });

  const wrongOf = (code: string) => (code === '000000' ? '000001' : '000000');

  it('entra com o código certo, no aparelho que pediu, uma vez só', async () => {
    const { code, deviceToken, expiresAt } = await service.issue(EMAIL);
    expect(code).toMatch(/^\d{6}$/);
    expect(expiresAt).toBe('2026-12-24T12:10:00.000Z');
    expect(await service.enter({ email: EMAIL, code, deviceToken })).toMatchObject({
      status: 'ok',
      token: 't',
    });
    expect(enter).toHaveBeenCalledWith(EMAIL);
    expect(await service.enter({ email: EMAIL, code, deviceToken })).toEqual({ status: 'expired' });
  });

  it('não grava o e-mail, o código nem o aparelho em texto', async () => {
    const { code, deviceToken } = await service.issue(EMAIL);
    const saved = JSON.stringify([...records]);
    for (const secret of [EMAIL, code, deviceToken]) expect(saved).not.toContain(secret);
  });

  it('5 erros gastam o código; antes disso, diz quantas tentativas restam', async () => {
    const { code, deviceToken } = await service.issue(EMAIL);
    const guess = { email: EMAIL, code: wrongOf(code), deviceToken };
    for (const attemptsLeft of [4, 3, 2, 1]) {
      expect(await service.enter(guess)).toEqual({ status: 'wrong', attemptsLeft });
    }
    expect(await service.enter(guess)).toEqual({ status: 'exhausted' });
    expect(await service.enter({ email: EMAIL, code, deviceToken })).toEqual({ status: 'expired' });
    expect(enter).not.toHaveBeenCalled();
  });

  it('outro aparelho não entra nem gasta as tentativas de quem pediu', async () => {
    const { code, deviceToken } = await service.issue(EMAIL);
    const other = await service.issue('bia@example.com');
    for (let i = 0; i < 6; i += 1) {
      expect(await service.enter({ email: EMAIL, code, deviceToken: other.deviceToken })).toEqual({
        status: 'expired',
      });
    }
    expect(await service.enter({ email: EMAIL, code, deviceToken })).toMatchObject({
      status: 'ok',
    });
  });

  it('vence em 10 minutos, e pedir outro invalida o anterior', async () => {
    const first = await service.issue(EMAIL);
    const second = await service.issue(EMAIL);
    expect(await service.enter({ email: EMAIL, ...first })).toEqual({ status: 'expired' });
    now += 10 * MINUTE;
    expect(await service.enter({ email: EMAIL, ...second })).toEqual({ status: 'expired' });
  });

  it('5 pedidos por hora e 15 por dia para o mesmo e-mail; recusado, o código em mãos ainda vale', async () => {
    let last = await service.issue(EMAIL);
    for (let i = 1; i < 5; i += 1) last = await service.issue(EMAIL);
    await expect(service.issue(EMAIL)).rejects.toMatchObject({ code: 'SIGN_IN_CODE_LIMIT' });
    expect(await service.enter({ email: EMAIL, ...last })).toMatchObject({ status: 'ok' });
    for (let hour = 0; hour < 2; hour += 1) {
      now += 61 * MINUTE;
      for (let i = 0; i < 5; i += 1) await service.issue(EMAIL);
    }
    now += 61 * MINUTE;
    await expect(service.issue(EMAIL)).rejects.toMatchObject({ code: 'SIGN_IN_CODE_LIMIT' });
    await expect(service.issue('bia@example.com')).resolves.toBeDefined();
  });

  it('e-mail que não saiu não conta no limite e o código não vale', async () => {
    for (let i = 0; i < 8; i += 1) {
      const issued = await service.issue(EMAIL);
      await service.withdraw(EMAIL, issued.requestId);
      expect(await service.enter({ email: EMAIL, ...issued })).toEqual({ status: 'expired' });
    }
  });

  it('sem a chave no ambiente, responde indisponível', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const unset = new SignInCodeService(store, { enter }, new SignInCodeSigner({}), () => 'p');
    await expect(unset.issue(EMAIL)).rejects.toMatchObject({
      code: 'SIGN_IN_CODE_UNAVAILABLE',
      status: 503,
    });
  });
});
