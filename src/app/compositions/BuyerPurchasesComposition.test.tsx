import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../shared/i18n';
import type { PurchaseEntry } from '../../ui/components/purchases/purchaseEntry';

const m = vi.hoisted(() => ({
  entries: [] as PurchaseEntry[],
  orders: [] as { id: string; status: string }[],
  bookings: [] as { id: string; status: string }[],
  loading: false,
  payOrder: vi.fn(),
  payBooking: vi.fn(),
  refund: vi.fn(),
  disputeRow: vi.fn(),
  Pass: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../../domain/payment', () => ({
  MySaleClaimsProvider: m.Pass,
  MyRefundRecoveriesProvider: m.Pass,
  RefundRecoveryStatus: () => null,
  PurchaseDisputeStatus: () => null,
  SaleClaimAction: () => null,
  useRefundRowStatus: () => m.refund,
  useBuyerDisputes: () => ({ disputeOf: () => undefined, rowStatusOf: m.disputeRow }),
}));
vi.mock('../../domain/support', () => ({
  MySupportCasesProvider: m.Pass,
  HelpRequestAction: () => null,
}));
vi.mock('../../domain/ticketing', () => ({
  TicketPurchaseDetails: () => null,
  useTicketPurchases: () => ({
    entries: m.entries,
    orders: m.orders,
    setPayingOrderId: m.payOrder,
    loading: m.loading,
    error: null,
    actions: { feedback: null, setFeedback: vi.fn() },
    reload: vi.fn(),
  }),
}));
vi.mock('../../domain/bookings', () => ({
  BookingPurchaseDetails: () => null,
  useBookingPurchases: () => ({
    entries: [],
    data: m.bookings,
    setPayingBookingId: m.payBooking,
    loading: false,
    error: null,
    reload: vi.fn(),
  }),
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
const show = (search = '') => {
  const screenOf = () => (
    <MemoryRouter initialEntries={[`/${search}`]}>
      <BuyerPurchasesComposition
        onOpenTickets={vi.fn()}
        onOpenBookings={vi.fn()}
        onOpenListing={vi.fn()}
      />
    </MemoryRouter>
  );
  const view = render(screenOf());
  return { ...view, rerender: () => view.rerender(screenOf()) };
};

describe('Compras com reembolso que não chegou (D56)', () => {
  beforeEach(async () => {
    m.entries = [canceled];
    m.refund.mockReset().mockReturnValue(null);
    m.disputeRow.mockReset().mockReturnValue(null);
    await i18n.changeLanguage('pt-BR');
  });

  it('falta a chave Pix: a lista abre em Pendentes, já com a compra que espera pela pessoa', () => {
    m.refund.mockReturnValue({
      status: { tone: 'warn', text: 'Informe a chave Pix' },
      needsAction: true,
    });
    show();
    expect(m.refund).toHaveBeenCalledWith('ticket_order', 'ord-1');
    expect(screen.getByRole('button', { name: 'Pendentes (1)' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByText('Informe a chave Pix')).toBeTruthy();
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

  it('o banco devolveu: a linha diz isso, e o reembolso que ainda anda continua mandando', () => {
    m.disputeRow.mockReturnValue({ tone: 'muted', text: 'Devolvido pelo banco' });
    const { unmount } = show();
    act(() => screen.getByRole('button', { name: 'Canceladas' }).click());
    expect(m.disputeRow).toHaveBeenCalledWith({
      referenceType: 'ticket_order',
      referenceId: 'ord-1',
    });
    expect(screen.getByText('Devolvido pelo banco')).toBeTruthy();
    unmount();

    m.refund.mockReturnValue({
      status: { tone: 'info', text: 'Reembolso em andamento' },
      needsAction: false,
    });
    show();
    act(() => screen.getByRole('button', { name: 'Canceladas' }).click());
    expect(screen.queryByText('Devolvido pelo banco')).toBeNull();
  });
});

describe('aviso da compra que espera pagamento (D56)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    m.refund.mockReturnValue(null);
    m.disputeRow.mockReturnValue(null);
    m.entries = [];
    m.orders = [];
    m.bookings = [];
    m.loading = false;
    await i18n.changeLanguage('pt-BR');
  });
  const pending = () => screen.getByRole('button', { name: /^Pendentes/ });

  it('ainda há o que decidir: abre o pagamento, depois de as compras carregarem', async () => {
    m.loading = true;
    const { rerender } = show('?menu=purchases&pay=ticket_order:o1');
    expect(m.payOrder).not.toHaveBeenCalled();
    m.loading = false;
    m.orders = [{ id: 'o1', status: 'pending_payment' }];
    rerender();
    await waitFor(() => expect(m.payOrder).toHaveBeenCalledExactlyOnceWith('o1'));
    expect(pending()).toHaveAttribute('aria-pressed', 'true');
  });

  it('reserva: abre o pagamento dela', async () => {
    m.bookings = [{ id: 'b1', status: 'pending_payment' }];
    show('?pay=booking:b1');
    await waitFor(() => expect(m.payBooking).toHaveBeenCalledExactlyOnceWith('b1'));
  });

  it('já venceu ou já foi paga: abre a aba em que a compra está', async () => {
    m.orders = [{ id: 'ord-1', status: 'expired' }];
    show('?pay=ticket_order:ord-1');
    await waitFor(() => expect(pending()).toHaveAttribute('aria-pressed', 'true'));
    expect(m.payOrder).not.toHaveBeenCalled();
  });

  it('paga: abre em Finalizadas', async () => {
    m.orders = [{ id: 'ord-1', status: 'paid' }];
    m.entries = [{ ...canceled, section: 'done', status: { tone: 'success', text: 'Pago' } }];
    show('?pay=ticket_order:ord-1');
    await waitFor(() => expect(screen.getByText('Pago')).toBeTruthy());
    expect(m.payOrder).not.toHaveBeenCalled();
  });
});
