import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { BuyerDispute, SellerDispute } from '../../types/paymentDispute';
import type { PayoutEntryView } from '../../types/receivables';

const m = vi.hoisted(() => ({ seller: vi.fn(), buyer: vi.fn(), recoveries: vi.fn() }));
vi.mock('../../application/usecases/listSellerDisputesUseCase', () => ({
  listSellerDisputesUseCase: m.seller,
}));
vi.mock('../../application/usecases/listBuyerDisputesUseCase', () => ({
  listBuyerDisputesUseCase: m.buyer,
}));
vi.mock('../../application/usecases/listMyRefundRecoveriesUseCase', () => ({
  listMyRefundRecoveriesUseCase: m.recoveries,
}));

import { useBuyerDisputes } from '../../hooks/useBuyerDisputes';
import {
  disputedSaleOf,
  saleDisputeCard,
  saleDisputeDeadline,
  saleDisputeLines,
  saleDisputeProof,
} from '../../utils/disputeView';
import { MyRefundRecoveriesProvider } from '../refunds/MyRefundRecoveriesProvider';
import { PurchaseDisputeStatus } from './PurchaseDisputeStatus';
import { SaleNoticeSheet } from '../receivables/SaleNoticeSheet';

const SALE = { referenceType: 'ticket_order', referenceId: 'ord-1' } as const;
const DAY = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

const sale = (overrides: Partial<SellerDispute> = {}): SellerDispute => ({
  ...SALE,
  title: 'Forró na Duna',
  code: 'UG-9PWC-5T4H',
  units: 1,
  timeZone: 'America/Fortaleza',
  reason: 'fraudulent',
  method: 'card',
  amountMinor: 12_000,
  status: 'open',
  outcome: null,
  usedAt: null,
  openedAt: inDays(-1),
  replyDueAt: inDays(5),
  payoutMinor: 10_800,
  paidOut: false,
  returnedAt: null,
  closedAt: null,
  caseId: 'case-1',
  ...overrides,
});
const purchase = (overrides: Partial<BuyerDispute> = {}): BuyerDispute => ({
  ...SALE,
  method: 'card',
  amountMinor: 12_000,
  status: 'open',
  openedAt: '2026-12-20T12:00:00.000Z',
  decidedAt: null,
  ...overrides,
});
const t = i18n.t.bind(i18n) as typeof i18n.t;
// O espaço do valor em reais é inseparável; aqui só importa o texto.
const plain = (text: string) => text.replace(/\u00a0/g, ' ');
const linesOf = (dispute: SellerDispute) => saleDisputeLines(dispute, t, 'pt-BR').map(plain);

const showSale = () =>
  render(
    <MyRefundRecoveriesProvider side="seller">
      <SaleNoticeSheet
        sale={SALE}
        onClose={vi.fn()}
        renderConversation={({ caseId, label }) => (
          <button type="button">{`${label} ${caseId}`}</button>
        )}
      />
    </MyRefundRecoveriesProvider>
  );
const showPurchase = (dispute: BuyerDispute) =>
  render(
    <MyRefundRecoveriesProvider>
      <PurchaseDisputeStatus dispute={dispute} />
    </MyRefundRecoveriesProvider>
  );

function Row() {
  const { rowStatusOf } = useBuyerDisputes();
  return <p>{rowStatusOf(SALE)?.text ?? 'sem mudança'}</p>;
}

beforeEach(async () => {
  m.seller.mockReset().mockResolvedValue([sale()]);
  m.buyer.mockReset().mockResolvedValue([purchase()]);
  m.recoveries.mockReset().mockResolvedValue([]);
  await i18n.changeLanguage('pt-BR');
});

describe('venda contestada no banco, para o parceiro (D56, tela t2)', () => {
  it('diz o que houve, o repasse que espera, a prova que falta e até quando ajudar', async () => {
    showSale();
    expect(await screen.findByText('Contestada no banco')).toBeTruthy();
    expect(screen.getByText('Forró na Duna')).toBeTruthy();
    expect(screen.getByText('A entrada foi registrada?')).toBeTruthy();
    expect(screen.getByText('Não')).toBeTruthy();
    expect(screen.getByText(/O Use Guide cuida da defesa. Se souber/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Contar o que aconteceu case-1' })).toBeTruthy();
    expect(linesOf(sale())).toEqual([
      'O comprador disse ao banco que não reconhece a compra.',
      'O repasse de R$ 108,00 espera a decisão.',
    ]);
  });

  it('com entrada registrada, a hora é a do lugar e o valor continua do parceiro', () => {
    const used = sale({ usedAt: '2026-11-29T01:41:00.000Z', timeZone: 'America/Manaus' });
    const proof = saleDisputeProof(used, t, 'pt-BR');
    expect(proof.answer).toContain('28 de nov.');
    expect(proof.answer).toContain('21:41');
    expect(proof.detail).toContain('o valor é seu mesmo');
    expect(linesOf({ ...used, status: 'deciding' })).toEqual([
      'O banco devolveu R$ 120,00 ao comprador.',
    ]);
  });

  it('repasse já feito vira dívida, e não desconto', () => {
    const paid = sale({ paidOut: true });
    expect(linesOf(paid)[1]).toContain('já foi feito');
    expect(saleDisputeProof(paid, t, 'pt-BR').detail).toContain('dívida');
    const lost = sale({ status: 'closed', outcome: 'lost_partner_pays', paidOut: true });
    expect(saleDisputeCard(lost)).toBe('lost');
    expect(linesOf(lost)[0]).toContain('Dívidas');
    expect(linesOf({ ...lost, paidOut: false })[0]).toContain('saíram do seu repasse');
  });

  it('motivo que o app não conhece tem frase geral; reserva fala de uso', () => {
    expect(linesOf(sale({ reason: 'subscription_canceled' }))[0]).toBe(
      'O comprador contestou esta compra no banco.'
    );
    const booking = sale({ referenceType: 'booking', referenceId: 'bk-1' });
    expect(saleDisputeProof(booking, t, 'pt-BR').question).toBe('O uso foi registrado?');
  });

  it('no Pix o banco já decidiu; passado o prazo, sobra ver a conversa', async () => {
    const pix = sale({ method: 'pix', status: 'deciding' });
    expect(saleDisputeDeadline(pix, t, 'pt-BR').text).toContain('decide sem ouvir a defesa');
    m.seller.mockResolvedValue([{ ...pix, replyDueAt: inDays(-1) }]);
    showSale();
    expect(await screen.findByText('O banco deu razão ao comprador')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ver a conversa case-1' })).toBeTruthy();
    expect(screen.getByText(/A equipe vai decidir/)).toBeTruthy();
  });

  it('encerrada: só o resultado, sem prova nem conversa', async () => {
    m.seller.mockResolvedValue([sale({ status: 'closed', outcome: 'won' })]);
    showSale();
    expect(await screen.findByText('O banco decidiu a seu favor')).toBeTruthy();
    expect(screen.queryByText('A entrada foi registrada?')).toBeNull();
    expect(screen.queryByRole('button', { name: /conversa|aconteceu/ })).toBeNull();
  });

  it('falha ao carregar oferece tentar de novo; venda sem contestação explica onde ver', async () => {
    m.seller.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([]);
    showSale();
    const retry = await screen.findByRole('button', { name: 'Tentar de novo' });
    retry.click();
    expect(await screen.findByText(/Não há nada em aberto nesta venda/)).toBeTruthy();
  });

  it('no extrato, só a venda à espera ou perdida leva à contestação', () => {
    const entry = (overrides: Partial<PayoutEntryView>) =>
      ({ ...SALE, holdReasons: [], canceledReason: undefined, ...overrides }) as PayoutEntryView;
    expect(disputedSaleOf(entry({ holdReasons: ['dispute'] }))).toEqual(SALE);
    expect(disputedSaleOf(entry({ canceledReason: 'dispute_lost' }))).toEqual(SALE);
    expect(disputedSaleOf(entry({ holdReasons: ['claim'] }))).toBeNull();
    expect(disputedSaleOf(entry({ holdReasons: ['dispute'], referenceType: 'plan' }))).toBeNull();
  });
});

describe('compra contestada, para quem comprou (D56, tela d1)', () => {
  it('aberta: ingressos suspensos e como desfazer um engano', async () => {
    showPurchase(purchase());
    expect(screen.getByText('Compra em disputa')).toBeTruthy();
    expect(screen.getByText(/titular do cartão.*Os ingressos ficam suspensos/)).toBeTruthy();
    expect(screen.getByText(/Peça ao banco para retirar/)).toBeTruthy();
    await waitFor(() => expect(m.recoveries).toHaveBeenCalled());
  });

  it('reserva por Pix fala da conta e da reserva', async () => {
    showPurchase(purchase({ method: 'pix', referenceType: 'booking' }));
    expect(screen.getByText(/titular da conta.*A reserva fica suspensa/)).toBeTruthy();
    await waitFor(() => expect(m.recoveries).toHaveBeenCalled());
  });

  it('devolvida diz o valor e a data; a favor da compra, nada aparece', async () => {
    const returned = purchase({ status: 'returned', decidedAt: '2026-12-22T12:00:00.000Z' });
    const { rerender } = showPurchase(returned);
    expect(plain(screen.getByText(/O banco devolveu R/).textContent ?? '')).toBe(
      'O banco devolveu R$ 120,00 em 22 de dez., e a compra foi encerrada.'
    );
    rerender(
      <MyRefundRecoveriesProvider>
        <PurchaseDisputeStatus dispute={purchase({ status: 'kept' })} />
      </MyRefundRecoveriesProvider>
    );
    expect(screen.queryByText(/banco/)).toBeNull();
    await waitFor(() => expect(m.recoveries).toHaveBeenCalled());
  });

  it('com reembolso que já conta a história, o aviso não se repete', async () => {
    m.recoveries.mockResolvedValue([{ ...SALE, id: 'rr_1', status: 'settled_by_dispute' }]);
    showPurchase(purchase({ status: 'returned', decidedAt: '2026-12-22T12:00:00.000Z' }));
    await waitFor(() => expect(screen.queryByText('O banco devolveu o valor')).toBeNull());
  });

  it('a linha da compra só muda quando o banco devolve; sem a lista, nada quebra', async () => {
    const first = render(<Row />);
    await waitFor(() => expect(m.buyer).toHaveBeenCalled());
    expect(screen.getByText('sem mudança')).toBeTruthy();
    first.unmount();

    m.buyer.mockResolvedValue([purchase({ status: 'returned' })]);
    const second = render(<Row />);
    expect(await screen.findByText('Devolvido pelo banco')).toBeTruthy();
    second.unmount();

    m.buyer.mockRejectedValue(new Error('offline'));
    render(<Row />);
    await waitFor(() => expect(m.buyer).toHaveBeenCalledTimes(3));
    expect(screen.getByText('sem mudança')).toBeTruthy();
  });
});
