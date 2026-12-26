import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type {
  PartnerEarnings,
  PartnerPayoutGroup,
  PartnerPayoutLine,
} from '../../types/partnerHome';

const m = vi.hoisted(() => ({ earnings: vi.fn() }));
vi.mock('../../application/usecases/getPartnerEarningsUseCase', () => ({
  getPartnerEarningsUseCase: m.earnings,
}));

import { type PartnerEarningsRenders, PartnerEarningsTab } from './PartnerEarningsTab';

const line = (id: string, serviceStartsAt: string, netMinor: number): PartnerPayoutLine => ({
  id,
  title: 'Passeio de buggy',
  referenceType: 'booking',
  serviceStartsAt,
  timeZone: 'America/Fortaleza',
  grossMinor: Math.round(netMinor / 0.85),
  buyerFeesMinor: 0,
  refundedMinor: 0,
  platformFeeMinor: Math.round(netMinor / 0.85) - netMinor,
  offsetMinor: 0,
  netMinor,
});

const EARNINGS: PartnerEarnings = {
  toReceiveMinor: 1670000,
  receivedThisMonthMinor: 894000,
  accounts: { count: 2, ready: 2 },
  payouts: [
    {
      id: 'g1',
      status: 'scheduled',
      date: '2026-11-06T13:00:00.000Z',
      accountKey: 'acc1',
      account: { maskedDocument: 'CNPJ ••••/0001-81', name: 'Buggy do Preá' },
      amountMinor: 518000,
      holdReasons: [],
      pix: null,
      lines: [
        line('a', '2026-11-03T15:00:00.000Z', 275400),
        line('b', '2026-11-04T15:00:00.000Z', 242600),
      ],
    },
    {
      id: 'g2',
      status: 'held',
      date: '2026-11-04T13:00:00.000Z',
      accountKey: 'acc1',
      account: { maskedDocument: 'CNPJ ••••/0001-81', name: 'Buggy do Preá' },
      amountMinor: 34000,
      holdReasons: ['claim'],
      pix: null,
      lines: [{ ...line('c', '2026-11-02T15:00:00.000Z', 34000), title: 'Kitesurf' }],
    },
  ],
};

const show = (renders: PartnerEarningsRenders = {}) => {
  const actions = { onOpenReports: vi.fn(), onOpenAccounts: vi.fn(), onOpenSale: vi.fn() };
  render(<PartnerEarningsTab renders={renders} {...actions} />);
  return actions;
};

describe('Ganhos (p20, p21)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    vi.clearAllMocks();
    m.earnings.mockResolvedValue(EARNINGS);
  });

  it('mostra a receber, recebido no mês, repasses programados e a venda retida', async () => {
    show();
    expect(await screen.findByText('em 2 repasses')).toBeTruthy();
    expect(screen.getByText('Passeio de buggy (3 de nov. e 4 de nov.)')).toBeTruthy();
    expect(screen.getByText('Cliente abriu reclamação')).toBeTruthy();
    expect(screen.getByText('Segurado até a decisão')).toBeTruthy();
    expect(screen.getByText('2 CNPJs · tudo certo')).toBeTruthy();
  });

  it('a folha do repasse mostra a conta, a taxa e cada venda', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: /6 de nov\./ }));
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByText('Repasse de 6 de nov.')).toBeTruthy();
    expect(within(sheet).getByText(/Cai na conta de Buggy do Preá · CNPJ/)).toBeTruthy();
    expect(within(sheet).getByText('Taxa de serviço, paga por você')).toBeTruthy();
    expect(within(sheet).getAllByText(/Passeio de buggy · /)).toHaveLength(2);
  });

  it('venda que vai por Pix diz o que falta e abre a venda; ao fechar, Ganhos busca de novo (B148)', async () => {
    const held = EARNINGS.payouts[1] as PartnerPayoutGroup;
    const pix = (id: string, status: 'needs_key' | 'in_progress') => ({
      ...held,
      id,
      holdReasons: ['refund'],
      pix: { referenceType: 'ticket_order' as const, referenceId: id, status },
    });
    m.earnings.mockResolvedValue({
      ...EARNINGS,
      payouts: [pix('ord_1', 'needs_key'), pix('ord_2', 'in_progress')],
    });
    const { onOpenSale } = show();
    expect(await screen.findByText('Falta a sua chave Pix')).toBeTruthy();
    expect(screen.getByText('Pix a caminho')).toBeTruthy();
    expect(screen.getAllByText('O valor desta venda vai por Pix')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: /Falta a sua chave Pix/ }));
    expect(onOpenSale).toHaveBeenCalledWith(
      expect.objectContaining({ referenceType: 'ticket_order', referenceId: 'ord_1' }),
      expect.any(Function)
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    onOpenSale.mock.calls[0]?.[1]();
    await waitFor(() => expect(m.earnings).toHaveBeenCalledTimes(2));
  });

  it('Extrato, Dívidas e Contas usam o que a composição monta', async () => {
    const { onOpenAccounts, onOpenReports } = show({
      renderStatement: () => <p>extrato</p>,
      renderDebts: () => <p>dívidas</p>,
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Extrato' }));
    expect(screen.getByText('extrato')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dívidas' }));
    expect(screen.getByText('dívidas')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Contas de recebimento/ }));
    expect(onOpenAccounts).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Relatórios/ }));
    expect(onOpenReports).toHaveBeenCalledTimes(1);
  });
});
