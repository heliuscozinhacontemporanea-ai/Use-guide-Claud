import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { CheckoutResultView } from './CheckoutResultView';

const mocks = vi.hoisted(() => ({ getOrder: vi.fn(), confirm: vi.fn() }));
vi.mock('../application/usecases/getTicketOrderUseCase', () => ({
  getTicketOrderUseCase: mocks.getOrder,
}));
vi.mock('../application/usecases/confirmTicketOrderPaymentReturnUseCase', () => ({
  confirmTicketOrderPaymentReturnUseCase: mocks.confirm,
}));

const order = (status: string) => ({
  order: { id: 'ord_12345678', status, totalMinor: 10600, eventSnapshot: { title: 'Luau' } },
});
const onWallet = vi.fn();
const onHome = vi.fn();
const open = () =>
  render(
    <CheckoutResultView
      orderId="ord_12345678"
      paymentIntentId="pi_1"
      onNavigateToWallet={onWallet}
      onBackHome={onHome}
    />
  );

describe('CheckoutResultView', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mocks.confirm.mockResolvedValue({});
    await i18n.changeLanguage('pt-BR');
  });

  it('pago: mostra o pedido e leva aos ingressos', async () => {
    mocks.getOrder.mockResolvedValue(order('paid'));
    open();
    expect(await screen.findByRole('heading', { name: 'Pagamento confirmado' })).toBeTruthy();
    expect(screen.getByText('Luau')).toBeTruthy();
    expect(screen.getByText(/106,00/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ver ingressos' }));
    expect(onWallet).toHaveBeenCalledOnce();
  });

  it('Pix ainda sem confirmação: não diz que foi pago', async () => {
    mocks.getOrder.mockResolvedValue(order('payment_processing'));
    open();
    expect(await screen.findByRole('heading', { name: 'Pagamento em processamento' })).toBeTruthy();
    expect(screen.queryByText('Pagamento confirmado')).toBeNull();
  });

  it.each([
    ['payment_failed', 'Paiement refusé'],
    ['expired', 'Le temps pour payer est écoulé'],
  ])('%s: explica no idioma da pessoa e volta ao início', async (status, title) => {
    await i18n.changeLanguage('fr');
    mocks.getOrder.mockResolvedValue(order(status));
    open();
    expect(await screen.findByRole('heading', { name: title })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: i18n.t('pages.backHome') }));
    expect(onHome).toHaveBeenCalledOnce();
  });

  it('erro ao consultar: mostra a falha, sem afirmar o resultado', async () => {
    mocks.getOrder.mockRejectedValue(new Error('rede'));
    open();
    expect(
      await screen.findByRole('heading', { name: 'Não foi possível verificar o pedido' })
    ).toBeTruthy();
  });
});
