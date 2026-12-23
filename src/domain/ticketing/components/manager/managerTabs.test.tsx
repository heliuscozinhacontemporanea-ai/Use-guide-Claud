import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { EventSalesAnalytics, Refund, TicketOrder } from '../../types/ticketing';
import { AttendeesTab } from './AttendeesTab';
import { RefundsTab } from './RefundsTab';
import { SalesTab } from './SalesTab';

const ORDER = { id: 'ord_12345678', code: 'UG-7K4M-9XWR' } as TicketOrder;

const refund = (status: Refund['status']) =>
  ({
    id: `ref-${status}`,
    orderId: 'ord_12345678',
    amountMinor: 5000,
    reason: 'Desistência',
    status,
    createdAt: '2026-12-20T22:00:00.000Z',
  }) as Refund;

const ANALYTICS: EventSalesAnalytics = {
  grossSalesMinor: 123456,
  discountsMinor: 0,
  platformFeesMinor: 0,
  paymentFeesMinor: 0,
  refundsMinor: 0,
  netSalesMinor: 110000,
  ticketsIssued: 1200,
  ticketsCheckedIn: 30,
  ticketsRefunded: 2,
};

describe('abas do painel de ingressos (admin)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  // O servidor grava `approved`; a tela esperava `succeeded` e mostrava "em processamento".
  it('reembolso aprovado pelo servidor aparece como concluído', () => {
    render(<RefundsTab refunds={[refund('approved')]} orders={[ORDER]} />);
    expect(screen.getByText('Reembolso concluído')).toBeTruthy();
    expect(screen.queryByText('Reembolso em processamento')).toBeNull();
    expect(screen.getByText('UG-7K4M-9XWR')).toBeTruthy();
  });

  it('cada situação de reembolso tem o próprio texto', () => {
    render(
      <RefundsTab
        orders={[ORDER]}
        refunds={(['requested', 'pending_provider', 'failed', 'rejected'] as const).map(refund)}
      />
    );
    for (const text of ['Reembolso pedido', 'Reembolso em processamento', 'Falha no reembolso']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getByText('Reembolso recusado')).toBeTruthy();
  });

  it('pedido mostra a situação traduzida e a hora do lugar do evento', async () => {
    await i18n.changeLanguage('fr');
    const order = {
      ...ORDER,
      status: 'chargeback',
      totalMinor: 0,
      createdAt: '2026-12-20T02:30:00.000Z',
      buyerSnapshot: { name: 'Ana' },
    } as TicketOrder;
    render(<AttendeesTab orders={[order]} timeZone="America/Manaus" />);
    expect(screen.getByText(i18n.t('ticketManager.orders.status.chargeback'))).toBeTruthy();
    expect(screen.getByText(/UG-7K4M-9XWR/)).toBeTruthy();
    // 02:30 UTC é 22:30 do dia 19 em Manaus (UTC−4).
    expect(screen.getByText(/19.*22:30/)).toBeTruthy();
    expect(screen.getByText(i18n.t('ticketLots.free'))).toBeTruthy();
  });

  it('vendas sem dados não mostram zeros; com dados, em reais no idioma ativo', async () => {
    const { rerender } = render(<SalesTab analytics={null} />);
    expect(screen.getByText('Ainda não há vendas nesta data.')).toBeTruthy();
    await i18n.changeLanguage('en');
    rerender(<SalesTab analytics={ANALYTICS} />);
    expect(screen.getByText('R$1,234.56')).toBeTruthy();
    expect(screen.getByText('1,200')).toBeTruthy();
    expect(document.body.textContent).not.toContain('NaN');
  });
});
