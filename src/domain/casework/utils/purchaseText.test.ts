import { beforeAll, describe, expect, it } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import { purchaseRecord, purchaseRow } from '../adapters/inMemoryCaseworkFixtures';
import type { PurchaseRecord } from '../types/casework';
import {
  purchaseLine,
  purchaseStatus,
  recordMoney,
  recordServiceLine,
  recordTicketLine,
  recordTransferNote,
} from './purchaseText';

const NOW = new Date('2026-12-10T12:00:00.000Z');
const PT = 'pt-BR';
const t = consoleI18n.t;
const plain = (text: unknown) => String(text).replace(/\u00a0/g, ' ');

beforeAll(async () => {
  await consoleI18nReady;
  await consoleI18n.changeLanguage(PT);
});

describe('textos da compra', () => {
  it('linha da busca: número e quantidade; situação com tom', () => {
    expect(purchaseLine(purchaseRow(), t)).toBe('UG-7K4M-9XWR · 3 ingressos');
    expect(purchaseLine(purchaseRow({ units: 1 }), t)).toBe('UG-7K4M-9XWR · 1 ingresso');
    expect(purchaseStatus(purchaseRow(), t)).toEqual({ tone: 'success', text: 'paga' });
    expect(purchaseStatus(purchaseRow({ status: 'chargeback' }), t).tone).toBe('danger');
  });

  it('serviço na hora do lugar', () => {
    // 23:00 UTC são 20:00 em Fortaleza.
    expect(recordServiceLine(purchaseRecord(), t, PT)).toMatch(/20:00.*Jericoacoara$/);
    expect(recordServiceLine(purchaseRecord({ startsAt: null, city: null }), t, PT)).toBe('');
  });

  const money = (overrides: Partial<PurchaseRecord>) =>
    recordMoney(purchaseRecord(overrides), t, PT).map(({ key, label, value, tone }) => ({
      key,
      label,
      value: plain(value),
      tone,
    }));

  it('dinheiro: pago em verde e repasse retido com a data', () => {
    expect(money({})).toEqual([
      { key: 'payment', label: 'Pix', value: 'R$ 369,00 · pago', tone: 'success' },
      {
        key: 'payout',
        label: t('casework.record.payout'),
        value: 'R$ 324,00 · retido até 23 de dez.',
        tone: 'warn',
      },
    ]);
  });

  it('dinheiro: devolução recusada em vermelho, repasse suspenso com o motivo', () => {
    const [, refund, payout] = money({
      refunds: [{ amountMinor: 10_000, status: 'failed', at: '2026-12-09T12:00:00.000Z' }],
      payout: {
        status: 'on_hold',
        amountMinor: 32_400,
        expectedAt: '2026-12-23T05:00:00.000Z',
        holdReasons: ['dispute'],
      },
    });
    expect(refund).toMatchObject({ key: 'refund-0', tone: 'danger' });
    expect(payout?.value).toContain(t('casework.holdReasons.dispute'));
  });

  it('com quem está cada ingresso', () => {
    const record = purchaseRecord();
    const lines = record.tickets.map((ticket) => recordTicketLine(ticket, record, t, PT, NOW));
    expect(lines).toEqual([
      'com @ana.souza',
      'com @ana.souza · nunca transferido',
      'com @bia.souza desde 6 de dez.',
    ]);
  });

  it('link de transferência aberto e ingresso usado aparecem na linha', () => {
    const record = purchaseRecord();
    const [first] = record.tickets;
    if (!first) throw new Error('compra sem ingresso');
    const open = { ...first, linkExpiresAt: '2026-12-11T12:00:00.000Z' };
    expect(recordTicketLine(open, record, t, PT, NOW)).toContain('link aberto até amanhã, 09:00');
    expect(
      recordTicketLine({ ...open, linkExpiresAt: '2026-12-09T12:00:00.000Z' }, record, t, PT, NOW)
    ).toBe('com @ana.souza');
    expect(recordTicketLine({ ...first, status: 'checked_in' }, record, t, PT, NOW)).toContain(
      t('casework.ticketStatus.checked_in')
    );
  });

  it('transferência: até quando, encerrada, não permitida ou não se aplica', () => {
    const note = (transfer: PurchaseRecord['transfer']) =>
      recordTransferNote(purchaseRecord({ transfer }), t, PT, NOW);
    expect(note({ allowed: true, until: '2026-12-20T21:00:00.000Z' })).toContain('18:00');
    expect(note({ allowed: true, until: '2026-12-09T21:00:00.000Z' })).toBe(
      'transferência encerrada'
    );
    expect(note({ allowed: false, until: null })).toBe('sem transferência');
    expect(note(null)).toBeUndefined();
  });
});
