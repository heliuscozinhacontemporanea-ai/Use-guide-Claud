import type { Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';

const m = vi.hoisted(() => ({ buyer: vi.fn(), seller: vi.fn() }));
vi.mock('../../../domain/payment', () => ({
  listBuyerDisputesUseCase: m.buyer,
  listSellerDisputesUseCase: m.seller,
}));

import { PaymentDisputeController } from './paymentDisputeController';

async function list(query: object, uid: string | null = 'uid-1') {
  const res = { status: vi.fn(), json: vi.fn(), setHeader: vi.fn(), locals: {}, req: {} };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  const req = { query, headers: {}, user: uid ? { uid } : undefined };
  await PaymentDisputeController.listMine(
    req as unknown as AuthenticatedRequest,
    res as unknown as Response
  );
  return { status: res.status.mock.calls[0]?.[0], body: res.json.mock.calls[0]?.[0] };
}

describe('contestações da própria pessoa (D56)', () => {
  beforeEach(() => {
    m.buyer.mockReset().mockResolvedValue([{ status: 'open' }]);
    m.seller.mockReset().mockResolvedValue([]);
  });

  it('cada lado lê com o uid do login, e nunca com o da URL', async () => {
    expect(await list({ role: 'buyer' })).toEqual({
      status: 200,
      body: { data: [{ status: 'open' }] },
    });
    expect(m.buyer).toHaveBeenCalledWith('uid-1');
    await list({ role: 'seller' });
    expect(m.seller).toHaveBeenCalledWith('uid-1');
    expect(m.buyer).toHaveBeenCalledTimes(1);
  });

  it('sem login 401; lado fora da lista ou parâmetro a mais 400', async () => {
    expect((await list({ role: 'buyer' }, null)).status).toBe(401);
    for (const query of [{}, { role: 'admin' }, { role: 'buyer', uid: 'outra' }]) {
      const refused = await list(query);
      expect(refused.status).toBe(400);
      expect(refused.body.error.code).toBe('VALIDATION_ERROR');
    }
    expect(m.buyer).not.toHaveBeenCalled();
  });

  it('falha interna não vaza a mensagem', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    m.buyer.mockRejectedValue(new Error('segredo do banco'));
    const failed = await list({ role: 'buyer' });
    expect(failed.status).toBe(500);
    expect(JSON.stringify([failed.body, log.mock.calls])).not.toContain('segredo');
    log.mockRestore();
  });
});
