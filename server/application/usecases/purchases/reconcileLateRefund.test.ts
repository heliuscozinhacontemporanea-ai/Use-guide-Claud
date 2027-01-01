import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InMemoryCaseStore } from '../../../domain/casework/adapters/inMemoryCaseStore';

const world = vi.hoisted(() => ({
  cases: null as unknown as InMemoryCaseStore,
  complete: vi.fn(),
  close: vi.fn(),
  recover: vi.fn(),
}));
vi.mock('../../../domain/casework/factory', async () => {
  const { CasePaymentCheckService } = await import(
    '../../../domain/casework/services/casePaymentCheckService'
  );
  return { getCasePaymentCheckService: () => new CasePaymentCheckService(world.cases) };
});
vi.mock('../refunds/completeRefundApplicationUseCase', () => ({
  completeRefundApplicationUseCase: world.complete,
}));
vi.mock('../refunds/closeRefundRecoveryApplicationUseCase', () => ({
  closeRefundRecoveryApplicationUseCase: world.close,
}));
vi.mock('../refunds/recoverLatePaymentApplicationUseCase', () => ({
  recoverLatePaymentApplicationUseCase: world.recover,
}));

import { openPaymentCheckCaseUseCase } from '../../../domain/casework';
import { InMemoryCaseStore as Cases } from '../../../domain/casework/adapters/inMemoryCaseStore';
import { reconcileLateRefund } from './reconcileLateRefund';

const PURCHASE = { type: 'ticket_order', id: 'ord_1' } as const;
const refund = (status: string) => ({ id: 're_1', payment_intent: 'pi_1', status });
const states = () => [...world.cases.cases.values()].map(({ state, outcome }) => [state, outcome]);

beforeEach(async () => {
  world.cases = new Cases();
  for (const mock of [world.complete, world.close, world.recover]) {
    mock.mockReset().mockResolvedValue(undefined);
  }
  await openPaymentCheckCaseUseCase({
    topic: 'payment_unmatched',
    subject: {
      ...PURCHASE,
      code: 'UG-4HQP-2C9T',
      title: 'Luau na Duna',
      startsAt: null,
      timeZone: null,
      city: null,
    },
    linkId: 'pi_1',
    cause: { code: 'payment_unmatched_late', facts: { amountMinor: 8_300 } },
    relatedUids: ['ana'],
    locale: 'pt-BR',
  });
});

describe('devolução de um pagamento que a compra não aceitou (D52, D56)', () => {
  it('o valor voltou: o caso que a conferência abriu termina sozinho', async () => {
    await reconcileLateRefund(PURCHASE, refund('succeeded'));
    expect(world.close).toHaveBeenCalledWith({ kind: 'late_payment', id: 'pi_1' }, 're_1');
    expect(states()).toEqual([['resolved', 'payment_returned']]);
  });

  it('em andamento ou recusada pelo banco: o caso continua aberto', async () => {
    await reconcileLateRefund(PURCHASE, refund('pending'));
    await reconcileLateRefund(PURCHASE, refund('failed'));
    expect(world.recover).toHaveBeenCalledOnce();
    expect(states()).toEqual([['queued', null]]);
  });
});
