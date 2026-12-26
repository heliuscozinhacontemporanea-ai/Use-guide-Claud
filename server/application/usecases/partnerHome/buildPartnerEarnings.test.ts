import { describe, expect, it } from 'vitest';
import type { PayoutEntryView } from '../../../domain/payment';
import { buildPartnerEarnings, type EarningsInput } from './buildPartnerEarnings';

function entry(overrides: Partial<PayoutEntryView>): PayoutEntryView {
  const row = {
    id: 'e1',
    referenceType: 'booking',
    referenceId: 'b1',
    code: 'UG-7K4M-9XWR',
    title: 'Passeio de buggy',
    accountKey: 'acc1',
    grossMinor: 30000,
    buyerFeesMinor: 0,
    refundedMinor: 0,
    platformFeeMinor: 4500,
    partnerAmountMinor: 25500,
    offsetMinor: 0,
    status: 'pending' as const,
    holdReasons: [],
    serviceStartsAt: '2026-11-03T13:00:00.000Z',
    timeZone: 'America/Fortaleza',
    units: 2,
    method: 'card' as const,
    serviceEndsAt: '2026-11-03T15:00:00.000Z',
    releaseAt: '2026-11-06T13:00:00.000Z',
    releasedAt: null,
    pixPayment: null,
    canceledReason: null,
    createdAt: '2026-11-01T12:00:00.000Z',
    ...overrides,
  };
  return {
    expectedAt: row.releasedAt ?? row.releaseAt,
    arrived: row.status === 'released',
    ...row,
  };
}

function input(overrides: Partial<EarningsInput> = {}): EarningsInput {
  return {
    timeZone: 'America/Fortaleza',
    nowIso: '2026-11-08T13:00:00.000Z',
    monthStartIso: '2026-11-01T03:00:00.000Z',
    open: [],
    released: [],
    pixShares: [],
    accounts: [
      { accountKey: 'acc1', maskedDocument: '••••/0001-81', itemIds: ['buggy'], ready: true },
      { accountKey: 'acc2', maskedDocument: '••••/0001-22', itemIds: ['pousada'], ready: false },
    ],
    names: new Map([
      ['buggy', 'Buggy do Preá'],
      ['pousada', 'Pousada Vento Leste'],
    ]),
    ...overrides,
  };
}

describe('buildPartnerEarnings', () => {
  it('agrupa por CNPJ e dia, separa a retida e desconta a dívida do que cai', () => {
    const view = buildPartnerEarnings(
      input({
        open: [
          entry({ id: 'a', releaseAt: '2026-11-06T13:00:00.000Z' }),
          entry({ id: 'b', releaseAt: '2026-11-06T20:00:00.000Z', partnerAmountMinor: 20000 }),
          entry({ id: 'c', releaseAt: '2026-11-06T20:00:00.000Z', accountKey: 'acc2' }),
          entry({
            id: 'held',
            status: 'on_hold',
            holdReasons: ['claim'],
            partnerAmountMinor: 3400,
          }),
          entry({ id: 'd', releaseAt: '2026-12-22T13:00:00.000Z', offsetMinor: 500 }),
        ],
      })
    );
    expect(view.payouts.map((group) => [group.status, group.amountMinor])).toEqual([
      ['scheduled', 45500],
      ['scheduled', 25500],
      ['scheduled', 25000],
      ['held', 3400],
    ]);
    expect(view.payouts[0]?.account).toEqual({
      maskedDocument: '••••/0001-81',
      name: 'Buggy do Preá',
    });
    expect(view.payouts[0]?.lines.map((line) => line.id)).toEqual(['a', 'b']);
    expect(view.payouts[3]?.holdReasons).toEqual(['claim']);
    expect(view.toReceiveMinor).toBe(45500 + 25500 + 25000 + 3400);
    expect(view.accounts).toEqual({ count: 2, ready: 1 });
  });

  it('pagos: só o mês atual soma em "Recebido", do mais recente para o antigo', () => {
    const view = buildPartnerEarnings(
      input({
        released: [
          entry({ id: 'nov', status: 'released', releasedAt: '2026-11-01T15:00:00.000Z' }),
          entry({ id: 'out', status: 'released', releasedAt: '2026-10-30T15:00:00.000Z' }),
        ],
      })
    );
    expect(view.receivedThisMonthMinor).toBe(25500);
    expect(view.payouts.map((group) => [group.status, group.lines[0]?.id])).toEqual([
      ['paid', 'nov'],
      ['paid', 'out'],
    ]);
  });

  it('já transferida e presa no Stripe: conta como a receber, no dia em que cai (D56)', () => {
    const view = buildPartnerEarnings(
      input({
        released: [
          entry({
            id: 'cartao',
            status: 'released',
            releasedAt: '2026-11-05T15:00:00.000Z',
            expectedAt: '2026-11-20T03:00:00.000Z',
            arrived: false,
          }),
        ],
      })
    );
    expect(view).toMatchObject({ toReceiveMinor: 25500, receivedThisMonthMinor: 0 });
    expect(view.payouts).toMatchObject([{ status: 'scheduled', date: '2026-11-20T03:00:00.000Z' }]);
  });

  it('venda paga por Pix fica sozinha e diz se falta a chave; contestada, vale a contestação (B148)', () => {
    const share = (referenceId: string, status: 'needs_key' | 'in_progress') => ({
      referenceType: 'booking',
      referenceId,
      title: 'Passeio de buggy',
      amountMinor: 25500,
      status,
    });
    const held = (referenceId: string, holdReasons: PayoutEntryView['holdReasons']) =>
      entry({ id: referenceId, referenceId, status: 'on_hold', holdReasons });
    const releasedAt = '2026-11-05T15:00:00.000Z';
    const pixPayment = { paidAt: releasedAt, transactionCode: 'E1' };
    const view = buildPartnerEarnings(
      input({
        open: [
          held('b1', ['refund']),
          held('b2', ['refund']),
          held('b3', ['refund', 'dispute']),
          held('b4', ['refund']),
        ],
        pixShares: [share('b1', 'needs_key'), share('b2', 'in_progress'), share('b3', 'needs_key')],
        released: [
          entry({ id: 'b5', referenceId: 'b5', status: 'released', releasedAt, pixPayment }),
          entry({ id: 'b6', referenceId: 'b6', status: 'released', releasedAt }),
        ],
      })
    );
    const sale = (referenceId: string) => ({ referenceType: 'booking', referenceId });
    expect(view.payouts.map((group) => [group.lines[0]?.id, group.pix])).toEqual([
      ['b1', { ...sale('b1'), status: 'needs_key' }],
      ['b2', { ...sale('b2'), status: 'in_progress' }],
      ['b3', null],
      ['b4', null],
      ['b6', null],
      ['b5', { ...sale('b5'), status: 'paid' }],
    ]);
  });
});
