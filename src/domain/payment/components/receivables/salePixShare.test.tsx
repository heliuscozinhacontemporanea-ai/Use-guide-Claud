import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { PayoutEntryView } from '../../types/receivables';
import type { MyRefundRecovery } from '../../types/refundRecovery';

const m = vi.hoisted(() => ({
  list: vi.fn(),
  inform: vi.fn(),
  disputes: vi.fn(),
  entries: [] as unknown[],
}));
vi.mock('../../application/usecases/listMyRefundRecoveriesUseCase', () => ({
  listMyRefundRecoveriesUseCase: m.list,
}));
vi.mock('../../application/usecases/informRefundPixKeyUseCase', () => ({
  informRefundPixKeyUseCase: m.inform,
}));
vi.mock('../../application/usecases/listSellerDisputesUseCase', () => ({
  listSellerDisputesUseCase: m.disputes,
}));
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

import { MyRefundRecoveriesProvider } from '../refunds/MyRefundRecoveriesProvider';
import { RefundRecoveryStatus } from '../refunds/RefundRecoveryStatus';
import { PayoutStatement } from './PayoutStatement';
import { SaleNoticeSheet } from './SaleNoticeSheet';

const SALE = { referenceType: 'ticket_order', referenceId: 'ord_1' } as const;
const share = (overrides: Partial<MyRefundRecovery> = {}): MyRefundRecovery => ({
  id: 'rr_1',
  sourceKind: 'partner_share',
  ...SALE,
  title: 'Luau na Duna',
  code: 'UG-7K4M-9XWR',
  amountMinor: 8_000,
  status: 'needs_key',
  refusedByBank: false,
  requestedAt: '2027-01-06T12:00:00.000Z',
  refusedAt: '2027-01-06T12:00:00.000Z',
  keyRefusedAt: null,
  pixKey: null,
  payment: null,
  finishedAt: null,
  ...overrides,
});
const KEY = {
  kind: 'email',
  masked: 'f***@exemplo.com',
  receivedAt: '2027-01-06T13:00:00.000Z',
} as const;

const showSale = () =>
  render(
    <MyRefundRecoveriesProvider side="seller">
      <SaleNoticeSheet sale={SALE} onClose={vi.fn()} renderConversation={() => null} />
    </MyRefundRecoveriesProvider>
  );

beforeEach(async () => {
  m.list.mockReset().mockResolvedValue([share()]);
  m.inform.mockReset();
  m.disputes.mockReset().mockResolvedValue([]);
  await i18n.changeLanguage('pt-BR');
});

describe('venda que vai por Pix, para quem vendeu (B148)', () => {
  it('diz de qual venda é, quanto e por quê, e a chave enviada muda a tela', async () => {
    m.inform.mockResolvedValue(share({ status: 'in_progress', pixKey: KEY }));
    showSale();
    expect(await screen.findByText('Precisamos da sua chave Pix')).toBeTruthy();
    expect(screen.getByText('Luau na Duna')).toBeTruthy();
    expect(screen.getByText('UG-7K4M-9XWR')).toBeTruthy();
    expect(screen.getByText(/Diga para onde enviar R\$\s80,00 por Pix/)).toBeTruthy();
    // Não houve tentativa no banco: o primeiro passo é a venda passar para o Pix, e mais nada.
    expect(screen.getAllByRole('listitem').map((step) => step.textContent)).toEqual([
      expect.stringContaining('Venda passou para o Pix'),
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Informar chave Pix' }));
    expect(await screen.findByText('Venda de Luau na Duna')).toBeTruthy();
    expect(screen.getByText(/no nome da empresa que vendeu/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'fin@exemplo.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar chave' }));
    expect(await screen.findByText('Seu Pix está a caminho')).toBeTruthy();
    expect(m.inform).toHaveBeenCalledWith('rr_1', { kind: 'email', value: 'fin@exemplo.com' });
    expect(m.disputes).not.toHaveBeenCalled();
  });

  it('chave recusada pede outra, no nome da empresa; paga, mostra o código', async () => {
    m.list.mockResolvedValue([share({ keyRefusedAt: '2027-01-07T10:00:00.000Z' })]);
    const { unmount } = showSale();
    expect(await screen.findByText(/não está no nome da sua empresa/)).toBeTruthy();
    unmount();
    m.list.mockResolvedValue([
      share({
        status: 'paid_by_pix',
        pixKey: KEY,
        payment: { paidAt: '2027-01-08T13:00:00.000Z', transactionCode: 'E123' },
      }),
    ]);
    showSale();
    expect(await screen.findByText('Venda paga por Pix')).toBeTruthy();
    expect(screen.getByText('Código E123')).toBeTruthy();
  });

  it('sem a lista, oferece tentar de novo; contestada, vale a contestação', async () => {
    m.list.mockRejectedValueOnce(new Error('offline'));
    const { unmount } = showSale();
    fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Precisamos da sua chave Pix')).toBeTruthy();
    unmount();
    m.list.mockResolvedValue([share({ status: 'settled_by_dispute' })]);
    showSale();
    expect(await screen.findByText(/Não há nada em aberto nesta venda/)).toBeTruthy();
    expect(m.disputes).toHaveBeenCalled();
  });

  it('quem compra e vende com a mesma conta vê cada coisa no lugar dela', async () => {
    const refund = share({ id: 'rr_2', sourceKind: 'ticket', refusedByBank: true });
    m.list.mockResolvedValue([share(), refund]);
    const { container, unmount } = render(
      <MyRefundRecoveriesProvider>
        <RefundRecoveryStatus sale={SALE} />
      </MyRefundRecoveriesProvider>
    );
    expect(await screen.findByText('O banco não aceitou o reembolso')).toBeTruthy();
    expect(within(container).queryByText('Precisamos da sua chave Pix')).toBeNull();
    unmount();
    showSale();
    expect(await screen.findByText('Precisamos da sua chave Pix')).toBeTruthy();
    expect(screen.queryByText('O banco não aceitou o reembolso')).toBeNull();
  });
});

describe('Extrato com venda por Pix (B148)', () => {
  const entry = (overrides: Partial<PayoutEntryView>): PayoutEntryView => ({
    id: 'po_1',
    ...SALE,
    code: 'UG-7K4M-9XWR',
    title: 'Luau na Duna',
    accountKey: 'key-1',
    grossMinor: 8_906,
    buyerFeesMinor: 906,
    refundedMinor: 0,
    platformFeeMinor: 0,
    partnerAmountMinor: 8_000,
    offsetMinor: 0,
    status: 'on_hold',
    holdReasons: ['refund'],
    serviceStartsAt: '2027-01-04T03:30:00.000Z',
    serviceEndsAt: '2027-01-04T07:00:00.000Z',
    timeZone: 'America/Fortaleza',
    units: 1,
    method: 'pix',
    releaseAt: '2027-01-06T07:00:00.000Z',
    releasedAt: null,
    pixPayment: null,
    expectedAt: '2027-01-06T07:00:00.000Z',
    arrived: false,
    canceledReason: null,
    createdAt: '2026-12-24T12:00:00.000Z',
    ...overrides,
  });

  it('a que espera a chave abre a própria tela; sem Pix, a retida continua como reembolso', async () => {
    m.entries = [
      entry({}),
      entry({ id: 'po_2', referenceId: 'ord_2', title: 'Forró na Duna' }),
      entry({ id: 'po_3', title: 'Show na praia', holdReasons: ['refund', 'claim'] }),
    ];
    const onOpenSale = vi.fn();
    render(
      <MyRefundRecoveriesProvider side="seller">
        <PayoutStatement accounts={[]} onOpenSale={onOpenSale} />
      </MyRefundRecoveriesProvider>
    );
    const luau = await screen.findByRole('button', { name: /Luau.*Falta a sua chave Pix/ });
    expect(screen.getByRole('button', { name: /Forró/ }).textContent).toContain('Em reembolso');
    expect(screen.getByRole('button', { name: /Show/ }).textContent).toContain('Em reclamação');
    fireEvent.click(luau);
    expect(onOpenSale).toHaveBeenCalledWith(SALE);
  });

  it('a paga por Pix mostra o dia e o código, com ou sem o provider', async () => {
    m.entries = [
      entry({
        status: 'released',
        holdReasons: [],
        arrived: true,
        releasedAt: '2027-01-08T13:00:00.000Z',
        expectedAt: '2027-01-08T13:00:00.000Z',
        pixPayment: { paidAt: '2027-01-08T13:00:00.000Z', transactionCode: 'E123' },
      }),
    ];
    render(<PayoutStatement accounts={[]} />);
    fireEvent.click(screen.getByRole('button', { name: /Luau.*Pago por Pix/ }));
    const sheet = within(await screen.findByRole('dialog'));
    await waitFor(() => expect(sheet.getByText('Código do Pix')).toBeTruthy());
    expect(sheet.getByText('E123')).toBeTruthy();
    expect(sheet.getByText('8 de jan.')).toBeTruthy();
  });
});
