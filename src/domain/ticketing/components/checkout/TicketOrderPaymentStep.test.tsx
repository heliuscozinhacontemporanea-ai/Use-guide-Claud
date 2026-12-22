import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { TicketOrder } from '../../types/ticketing';
import { TicketOrderPaymentStep } from './TicketOrderPaymentStep';

const ORDER = {
  id: 'ord_12345678',
  status: 'pending_payment',
  subtotalMinor: 10000,
  discountMinor: 0,
  serviceFeeMinor: 600,
  expiresAt: '2026-12-22T12:09:05.000Z',
  totalMinor: 10600,
  salesPolicySnapshot: {
    cancellationPolicy: 'moderate',
    serviceFeeMode: 'pass_to_buyer',
    allowTicketTransfer: true,
    ticketTransferCutoffHours: 4,
  },
} as TicketOrder;

const SERVER_NOW = '2026-12-22T12:00:00.000Z';

describe('TicketOrderPaymentStep', () => {
  afterEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('destaca a taxa de serviço e a política gravada, numa linha, antes do pagamento', async () => {
    await i18n.changeLanguage('fr');
    render(
      <TicketOrderPaymentStep order={ORDER} serverNow={SERVER_NOW} form={null} error={null} />
    );
    expect(screen.getByText('Frais de service')).toBeTruthy();
    expect(screen.getByText(/^6,00/)).toBeTruthy();
    expect(screen.getByText(/Politique de cette commande \(Modérée\)/)).toBeTruthy();
    expect(screen.getByText(/jusqu’à 7 jours avant le début/)).toBeTruthy();
  });

  it('mostra o tempo que falta, o formulário e a recusa', () => {
    render(
      <TicketOrderPaymentStep
        order={ORDER}
        serverNow={SERVER_NOW}
        form={<p>formulário</p>}
        error="Cartão recusado"
      />
    );
    expect(screen.getByRole('timer')).toHaveTextContent('09:0');
    expect(screen.getByText(/Total: R\$\s?106,00/)).toBeTruthy();
    expect(screen.getByText('formulário')).toBeTruthy();
    expect(screen.getByRole('alert')).toHaveTextContent('Cartão recusado');
  });
});
