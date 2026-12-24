import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ erase: vi.fn(), disputes: vi.fn(), accounts: vi.fn() }));
vi.mock('../../../domain/payment', () => ({ eraseExpiredRefundPixKeysUseCase: m.erase }));
vi.mock('../../../application/usecases/disputes/settleOverdueDisputesApplicationUseCase', () => ({
  settleOverdueDisputesApplicationUseCase: m.disputes,
}));
vi.mock(
  '../../../application/usecases/paymentAccounts/refreshPaymentAccountsApplicationUseCase',
  () => ({ refreshPaymentAccountsApplicationUseCase: m.accounts })
);

import { InternalPaymentsController } from './internalPaymentsController';

async function run() {
  const res = { status: vi.fn(), json: vi.fn(), req: {}, getHeader: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  await InternalPaymentsController.daily({} as Request, res as unknown as Response);
  return { status: res.status.mock.calls[0]?.[0], body: res.json.mock.calls[0]?.[0] };
}

describe('rotina diária dos pagamentos (D56)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.erase.mockResolvedValue(1);
    m.disputes.mockResolvedValue(2);
    m.accounts.mockResolvedValue(3);
  });

  it('apaga chaves vencidas, termina contestações e confere as contas', async () => {
    await expect(run()).resolves.toEqual({
      status: 200,
      body: { data: { erasedKeys: 1, disputes: 2, accounts: 3 } },
    });
  });

  it('falha responde 500 sem o detalhe, para o Scheduler tentar de novo', async () => {
    m.accounts.mockRejectedValue(new Error('segredo interno'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { status, body } = await run();
    expect(status).toBe(500);
    expect(body.error.code).toBe('PAYMENTS_DAILY_FAILED');
    expect(JSON.stringify(body)).not.toContain('segredo interno');
    log.mockRestore();
  });
});
