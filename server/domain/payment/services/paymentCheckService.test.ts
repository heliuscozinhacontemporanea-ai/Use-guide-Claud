import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemoryPaymentMonitorAdapter } from '../adapters/inMemoryPaymentMonitorAdapter';
import type { ProviderRefundActivity } from '../types/paymentMonitor';
import { PaymentCheckService } from './paymentCheckService';

// 6h10 em Brasília.
const NOW = new Date('2026-12-24T09:10:00.000Z');
const refund = (over: Partial<ProviderRefundActivity>): ProviderRefundActivity => ({
  refundId: 're_1',
  createdAt: '2026-12-23T20:00:00.000Z',
  paymentIntentId: 'pi_1',
  status: 'succeeded',
  metadata: {},
  paymentMetadata: { referenceType: 'booking', referenceId: 'bk_1' },
  amountMinor: 8300,
  paidMinor: 8300,
  refundedMinor: 8300,
  ...over,
});

describe('conferência do dia com o Stripe (D56)', () => {
  let monitor: InMemoryPaymentMonitorAdapter;
  const listPayments = vi.fn();
  const listRefunds = vi.fn();
  let service: PaymentCheckService;
  let now = NOW;

  beforeEach(() => {
    now = NOW;
    monitor = new InMemoryPaymentMonitorAdapter();
    listPayments.mockReset().mockResolvedValue([]);
    listRefunds.mockReset().mockResolvedValue([]);
    service = new PaymentCheckService(monitor, { listPayments, listRefunds } as never, () => now);
  });
  const round = { payments: 3, corrected: 1, casesOpened: 0 };

  it('na primeira vez olha um dia; depois continua de onde parou, até 15 minutos atrás', async () => {
    const first = await service.listNewActivity();
    expect(listPayments).toHaveBeenCalledWith({
      from: new Date('2026-12-23T09:10:00.000Z'),
      to: new Date('2026-12-24T08:55:00.000Z'),
    });
    await service.record({ ...round, coveredUntil: first.coveredUntil });
    now = new Date('2026-12-26T09:10:00.000Z');
    await service.listNewActivity();
    expect(listPayments).toHaveBeenLastCalledWith({
      from: new Date('2026-12-24T08:55:00.000Z'),
      to: new Date('2026-12-26T08:55:00.000Z'),
    });
  });

  it('depois de semanas parada, olha no máximo 7 dias', async () => {
    await service.record({ ...round, coveredUntil: '2026-11-01T00:00:00.000Z' });
    await service.listNewActivity();
    expect(listPayments.mock.calls[0]?.[0].from).toEqual(new Date('2026-12-17T09:10:00.000Z'));
  });

  it('só separa a devolução concluída que não saiu do app', async () => {
    const outside = refund({});
    listRefunds.mockResolvedValue([
      outside,
      refund({ status: 'pending' }),
      refund({ status: 'failed' }),
      refund({ metadata: { referenceType: 'ticket_refund', refundId: 'rf_1' } }),
      refund({ metadata: { referenceType: 'booking_late_refund' } }),
    ]);
    expect((await service.listNewActivity()).outsideRefunds).toEqual([outside]);
  });

  it('o dia é o de Brasília, e rodar de novo no mesmo dia soma', async () => {
    now = new Date('2026-12-25T01:00:00.000Z');
    await service.record({ ...round, coveredUntil: 'a' });
    await expect(
      service.record({ payments: 2, corrected: 0, casesOpened: 1, coveredUntil: 'b' })
    ).resolves.toEqual({
      day: '2026-12-24',
      finishedAt: now.toISOString(),
      coveredUntil: 'b',
      payments: 5,
      corrected: 1,
      casesOpened: 1,
    });
  });
});
