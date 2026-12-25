import type { Request, Response } from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  erase: vi.fn(),
  disputes: vi.fn(),
  check: vi.fn(),
  accounts: vi.fn(),
  watch: vi.fn(),
}));
vi.mock('../../../domain/payment', () => ({ eraseExpiredRefundPixKeysUseCase: m.erase }));
vi.mock('../../../application/usecases/disputes/settleOverdueDisputesApplicationUseCase', () => ({
  settleOverdueDisputesApplicationUseCase: m.disputes,
}));
vi.mock('../../../application/usecases/paymentChecks/runPaymentCheckApplicationUseCase', () => ({
  runPaymentCheckApplicationUseCase: m.check,
}));
vi.mock(
  '../../../application/usecases/paymentAccounts/refreshPaymentAccountsApplicationUseCase',
  () => ({ refreshPaymentAccountsApplicationUseCase: m.accounts })
);
vi.mock('../../../application/usecases/stripeEvents/watchStripeEventsApplicationUseCase', () => ({
  watchStripeEventsApplicationUseCase: m.watch,
}));

import { InternalPaymentsController } from './internalPaymentsController';

async function run(handler: 'daily' | 'webhookWatch') {
  const res = { status: vi.fn(), json: vi.fn(), req: {}, getHeader: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  await InternalPaymentsController[handler]({} as Request, res as unknown as Response);
  return { status: res.status.mock.calls[0]?.[0], body: res.json.mock.calls[0]?.[0] };
}

describe('rotinas dos pagamentos (D56)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    m.erase.mockResolvedValue(1);
    m.disputes.mockResolvedValue(2);
    m.check.mockResolvedValue({ day: '2026-12-24' });
    m.accounts.mockResolvedValue(3);
    m.watch.mockResolvedValue({ found: 0 });
  });
  afterEach(() => vi.restoreAllMocks());

  it('todo dia: chaves vencidas, contestações, conferência com o Stripe e contas', async () => {
    await expect(run('daily')).resolves.toEqual({
      status: 200,
      body: {
        data: { erasedKeys: 1, disputes: 2, check: { day: '2026-12-24' }, accounts: 3 },
      },
    });
  });

  it('uma parte com erro não impede as outras e responde 500 sem o detalhe', async () => {
    m.erase.mockRejectedValue(new Error('segredo interno'));
    const { status, body } = await run('daily');
    expect(status).toBe(500);
    expect(body.error.code).toBe('PAYMENTS_DAILY_FAILED');
    expect(JSON.stringify(body)).not.toContain('segredo interno');
    for (const part of [m.disputes, m.check, m.accounts]) expect(part).toHaveBeenCalledTimes(1);
  });

  it('vigia dos avisos: 200 com o resultado; Stripe fora do ar, 500 sem o detalhe', async () => {
    await expect(run('webhookWatch')).resolves.toEqual({
      status: 200,
      body: { data: { found: 0 } },
    });
    m.watch.mockRejectedValue(new Error('segredo interno'));
    const { status, body } = await run('webhookWatch');
    expect(status).toBe(500);
    expect(body.error.code).toBe('WEBHOOK_WATCH_FAILED');
    expect(JSON.stringify(body)).not.toContain('segredo interno');
  });
});
