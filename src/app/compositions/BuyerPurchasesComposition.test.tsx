import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../shared/i18n';
import type { PurchaseEntry } from '../../ui/components/purchases/purchaseEntry';

const m = vi.hoisted(() => ({
  entries: [] as PurchaseEntry[],
  refund: vi.fn(),
  Pass: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../../domain/payment', () => ({
  MySaleClaimsProvider: m.Pass,
  MyRefundRecoveriesProvider: m.Pass,
  RefundRecoveryStatus: () => null,
  SaleClaimAction: () => null,
  useRefundRowStatus: () => m.refund,
}));
vi.mock('../../domain/support', () => ({
  MySupportCasesProvider: m.Pass,
  HelpRequestAction: () => null,
}));
vi.mock('../../domain/ticketing', () => ({
  TicketPurchaseDetails: () => null,
  useTicketPurchases: () => ({
    entries: m.entries,
    loading: false,
    error: null,
    actions: { feedback: null, setFeedback: vi.fn() },
    reload: vi.fn(),
  }),
}));
vi.mock('../../domain/bookings', () => ({
  BookingPurchaseDetails: () => null,
  useBookingPurchases: () => ({ entries: [], loading: false, error: null, reload: vi.fn() }),
}));
vi.mock('./renderBookingPayment', () => ({ renderBookingPayment: () => null }));

import { BuyerPurchasesComposition } from './BuyerPurchasesComposition';

const canceled: PurchaseEntry = {
  key: 'ticket:ord-1',
  section: 'canceled',
  icon: null,
  title: 'Luau na Duna',
  code: 'UG-7K4M-9XWR',
  purchasedAt: '2026-12-24T12:00:00.000Z',
  serviceLine: 'Evento em 2 de jan.',
  amountMinor: 15_000,
  struck: true,
  status: { tone: 'muted', text: 'Reembolsado' },
};
const show = () =>
  render(
    <BuyerPurchasesComposition
      onOpenTickets={vi.fn()}
      onOpenBookings={vi.fn()}
      onOpenListing={vi.fn()}
    />
  );

describe('Compras com reembolso que não chegou (D56)', () => {
  beforeEach(async () => {
    m.entries = [canceled];
    m.refund.mockReset().mockReturnValue(null);
    await i18n.changeLanguage('pt-BR');
  });

  it('falta a chave Pix: a lista abre em Pendentes, já com a compra que espera pela pessoa', () => {
    m.refund.mockReturnValue({
      status: { tone: 'warn', text: 'Informe a chave Pix para receber' },
      needsAction: true,
    });
    show();
    expect(m.refund).toHaveBeenCalledWith('ticket_order', 'ord-1');
    expect(screen.getByRole('button', { name: 'Pendentes (1)' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByText('Informe a chave Pix para receber')).toBeTruthy();
  });

  it('com a equipe: a compra segue em Canceladas e diz que o reembolso anda', () => {
    m.refund.mockReturnValue({
      status: { tone: 'info', text: 'Reembolso em andamento' },
      needsAction: false,
    });
    show();
    expect(screen.getByRole('button', { name: 'Finalizadas' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    act(() => screen.getByRole('button', { name: 'Canceladas' }).click());
    expect(screen.getByText('Reembolso em andamento')).toBeTruthy();
    expect(screen.queryByText('Reembolsado')).toBeNull();
  });
});
