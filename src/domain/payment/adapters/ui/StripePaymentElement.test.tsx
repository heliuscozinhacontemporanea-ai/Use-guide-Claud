import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import { StripePaymentElement } from './StripePaymentElement';

const loader = vi.hoisted(() => ({ getStripe: vi.fn(), isStripeConfigured: true }));
vi.mock('../stripeLoader', () => loader);

const reportHandledError = vi.hoisted(() => vi.fn());
vi.mock('../../../../shared/infrastructure/errorReporting/clientErrorReporter', () => ({
  reportHandledError,
}));

const seen = vi.hoisted(() => ({ options: null as unknown }));
const stripe = vi.hoisted(() => ({ confirmPayment: vi.fn() }));
vi.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children }: { children: ReactNode }) => (
    <div data-testid="stripe-elements">{children}</div>
  ),
  PaymentElement: ({ options }: { options: unknown }) => {
    seen.options = options;
    return <div data-testid="payment-element" />;
  },
  ExpressCheckoutElement: () => null,
  useStripe: () => stripe,
  useElements: () => ({}),
}));

function renderPayment(holdKept = false) {
  return render(<StripePaymentElement clientSecret="pi_secret" orderId="o1" holdKept={holdKept} />);
}

describe('StripePaymentElement: Stripe.js que não carregou (print d21)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    loader.getStripe.mockReset();
    loader.isStripeConfigured = true;
    reportHandledError.mockReset();
  });

  it('enquanto carrega, mostra o carregamento com nome para o leitor de tela', () => {
    loader.getStripe.mockReturnValue(new Promise(() => undefined));
    renderPayment();
    expect(screen.getByRole('status')).toHaveTextContent('Carregando o pagamento…');
    expect(screen.queryByTestId('stripe-elements')).toBeNull();
  });

  it('falhou: aviso, vaga guardada e relato; "Tentar de novo" baixa de novo e abre o formulário', async () => {
    loader.getStripe
      .mockRejectedValueOnce(new Error('Failed to load Stripe.js'))
      .mockResolvedValueOnce({});
    renderPayment(true);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o pagamento'
    );
    expect(screen.getByText('A sua vaga continua guardada até o tempo acabar.')).toBeTruthy();
    expect(reportHandledError).toHaveBeenCalledTimes(1);
    expect(reportHandledError.mock.calls[0]?.[0]).toMatchObject({
      name: 'StripeLoadError',
      message: 'STRIPE_JS_LOAD_FAILED',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByTestId('payment-element')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(loader.getStripe).toHaveBeenCalledTimes(2);
  });

  it('plano e dívida não têm vaga guardada: o aviso sai sem essa linha', async () => {
    loader.getStripe.mockRejectedValue(new Error('Failed to load Stripe.js'));
    renderPayment(false);
    await screen.findByRole('alert');
    expect(screen.queryByText('A sua vaga continua guardada até o tempo acabar.')).toBeNull();
  });

  it('sem chave publicável, avisa que o pagamento online está indisponível e não baixa nada', () => {
    loader.isStripeConfigured = false;
    renderPayment();
    expect(screen.getByText('Pagamentos online indisponíveis no momento.')).toBeTruthy();
    expect(loader.getStripe).not.toHaveBeenCalled();
  });

  it('em francês, os textos do aviso também mudam', async () => {
    await i18n.changeLanguage('fr');
    loader.getStripe.mockRejectedValue(new Error('Failed to load Stripe.js'));
    renderPayment(true);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le paiement n’a pas pu être chargé'
    );
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeTruthy();
  });
});

describe('StripePaymentElement: compra de ingresso ou reserva (D56)', () => {
  beforeEach(() => {
    loader.isStripeConfigured = true;
    loader.getStripe.mockReset().mockResolvedValue({});
  });

  async function renderPurchase() {
    const { unmount } = render(
      <StripePaymentElement
        clientSecret="pi_secret"
        orderId="o1"
        payNote={<p>Ingressos guardados</p>}
        payerEmail="compradora@exemplo.com"
      />
    );
    await screen.findByTestId('payment-element');
    unmount();
    return seen.options;
  }

  it('em português o Pix vem primeiro, com o e-mail da conta, e as carteiras ficam só em cima', async () => {
    await i18n.changeLanguage('pt-BR');
    expect(await renderPurchase()).toMatchObject({
      paymentMethodOrder: ['pix', 'card'],
      defaultValues: { billingDetails: { email: 'compradora@exemplo.com' } },
      wallets: { applePay: 'never', googlePay: 'never' },
    });
  });

  it('em francês o cartão vem primeiro', async () => {
    await i18n.changeLanguage('fr');
    expect(await renderPurchase()).toMatchObject({ paymentMethodOrder: ['card', 'pix'] });
  });
});

describe('StripePaymentElement: envio do pagamento (D52)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    loader.isStripeConfigured = true;
    loader.getStripe.mockReset().mockResolvedValue({});
    stripe.confirmPayment.mockReset();
  });

  async function pay(result: unknown) {
    stripe.confirmPayment.mockResolvedValue(result);
    const onSuccess = vi.fn();
    const onError = vi.fn();
    render(
      <StripePaymentElement
        clientSecret="pi_secret"
        orderId="o1"
        holdKept
        submitLabel="Pagar"
        onSuccess={onSuccess}
        onError={onError}
      />
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Pagar' }));
    await screen.findByRole('button', { name: 'Pagar' });
    return { onSuccess, onError };
  }

  it('QR do Pix fechado sem pagar deixa o formulário aberto, sem dizer que enviou', async () => {
    const { onSuccess, onError } = await pay({
      paymentIntent: { id: 'pi_1', status: 'requires_action' },
    });
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('pagamento aprovado ou em análise avisa a tela', async () => {
    const paid = await pay({ paymentIntent: { id: 'pi_1', status: 'processing' } });
    expect(paid.onSuccess).toHaveBeenCalledWith('pi_1');
  });

  it('recusa mostra o motivo do banco', async () => {
    const { onError } = await pay({ error: { type: 'card_error', message: 'Cartão recusado' } });
    expect(onError).toHaveBeenCalledWith('Cartão recusado');
  });

  it('erro técnico do Stripe não aparece: a tela mostra o texto do app', async () => {
    const { onError } = await pay({
      error: { type: 'invalid_request_error', message: 'Received unknown parameter: x' },
    });
    expect(onError).toHaveBeenCalledWith('Não foi possível processar o pagamento.');
  });
});
