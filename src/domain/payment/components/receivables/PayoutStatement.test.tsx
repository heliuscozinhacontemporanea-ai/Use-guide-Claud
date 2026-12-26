import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { PayoutEntryView } from '../../types/receivables';

const m = vi.hoisted(() => ({ entries: [] as unknown[] }));
vi.mock('../../hooks/usePartnerPayouts', () => ({
  usePartnerPayouts: () => ({
    entries: m.entries,
    loading: false,
    error: null,
    hasMore: false,
    reload: vi.fn(),
    loadMore: vi.fn(),
  }),
}));

import { PayoutStatement } from './PayoutStatement';

const sale = (overrides: Partial<PayoutEntryView>): PayoutEntryView => ({
  id: 'po_ticket_order_1',
  referenceType: 'ticket_order',
  referenceId: 'ord_1',
  code: 'UG-7K4M-9XWR',
  title: 'Luau na Duna',
  accountKey: 'key-1',
  grossMinor: 15_000,
  buyerFeesMinor: 600,
  refundedMinor: 0,
  platformFeeMinor: 1_440,
  partnerAmountMinor: 12_960,
  offsetMinor: 0,
  status: 'pending',
  holdReasons: [],
  // 23:30 de 3 de janeiro em Manaus: em Brasília já é dia 4.
  serviceStartsAt: '2099-01-04T03:30:00.000Z',
  serviceEndsAt: '2099-01-04T07:00:00.000Z',
  timeZone: 'America/Manaus',
  units: 2,
  method: 'card',
  releaseAt: '2099-01-06T07:00:00.000Z',
  releasedAt: null,
  pixPayment: null,
  expectedAt: '2099-01-23T03:00:00.000Z',
  arrived: false,
  canceledReason: null,
  createdAt: '2098-12-24T12:00:00.000Z',
  ...overrides,
});

const row = (name: RegExp) => screen.getByRole('button', { name });

describe('Extrato por venda (D56, tela t1)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('cada venda diz o que foi vendido, o dia no lugar do evento e quando o dinheiro cai', () => {
    m.entries = [
      sale({}),
      // Transferida, mas o cartão ainda não liberou: continua com a previsão.
      sale({ id: 'b', title: 'Forró na Duna', status: 'released', units: 1, method: 'pix' }),
      sale({ id: 'c', title: 'Show na praia', status: 'released', arrived: true }),
      sale({
        id: 'd',
        title: 'Passeio de buggy',
        referenceType: 'booking',
        status: 'canceled',
        canceledReason: 'fully_refunded',
        method: null,
      }),
    ];
    render(<PayoutStatement accounts={[]} />);
    expect(row(/Luau/).textContent).toContain('2 ingressos no cartão · evento em 3 de jan.');
    expect(row(/Luau/).textContent).toContain('Previsão: 23 de jan.');
    expect(row(/Forró/).textContent).toContain('1 ingresso no Pix');
    expect(row(/Forró/).textContent).toContain('Previsão: 23 de jan.');
    expect(row(/Show/).textContent).toContain('Repassado');
    expect(row(/buggy/).textContent).toContain('Reserva · serviço em 3 de jan.');
    expect(row(/buggy/).textContent).toContain('Reembolsada');
    expect(row(/buggy/).textContent).not.toContain('R$');
  });

  it('tocar abre a venda com a conta inteira e o pedido de ajuda', () => {
    m.entries = [sale({ offsetMinor: 960 })];
    render(<PayoutStatement accounts={[]} renderHelp={(entry) => <p>ajuda {entry.code}</p>} />);
    fireEvent.click(row(/Luau/));
    const sheet = within(screen.getByRole('dialog'));
    const values = sheet.getAllByRole('definition').map((item) => item.textContent);
    expect(values).toContain('−\u00a0R$\u00a014,40');
    expect(values).toContain('−\u00a0R$\u00a09,60');
    expect(values).toContain('R$\u00a0120,00');
    expect(values).toContain('23 de jan.');
    expect(sheet.getByText('ajuda UG-7K4M-9XWR')).toBeTruthy();
  });

  it('a contestada abre a tela da contestação', () => {
    const onOpenSale = vi.fn();
    m.entries = [sale({ status: 'on_hold', holdReasons: ['dispute'] })];
    render(<PayoutStatement accounts={[]} onOpenSale={onOpenSale} />);
    expect(row(/Luau/).textContent).toContain('Contestada');
    fireEvent.click(row(/Luau/));
    expect(onOpenSale).toHaveBeenCalledWith({
      referenceType: 'ticket_order',
      referenceId: 'ord_1',
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
