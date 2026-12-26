import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PurchasePaymentStatus } from '../../../shared/hooks/usePaymentOutcome';
import { useUIStore } from '../../../shared/stores/useUIStore';
import { keepChoice } from '../../../shared/utils/keptChoice';
import { i18n } from '../../../shared/i18n';
import { ApiRequestError } from '../../../shared/infrastructure/firebase/apiResponse';
import { purchaseCheckout } from '../../../test/purchaseCheckout';
import type { RenderPurchasePayment } from '../../../ui/components/purchases/PurchaseOutcomeView';
import type { PublicTicketTypeProjection } from '../types/ticketing';
import { EventTicketingPurchasePanel } from './EventTicketingPurchasePanel';

const mocks = vi.hoisted(() => ({
  user: { value: null as unknown },
  ticketTypes: [] as unknown[],
  occurrences: [{ id: 'oc1', startsAt: '2027-01-02T20:00:00.000Z' }],
  reload: vi.fn(async () => undefined),
  createOrder: vi.fn(),
  quote: vi.fn(),
  expire: vi.fn(async () => undefined),
  status: vi.fn(),
  intent: vi.fn(),
  verifyEmail: vi.fn(),
}));

vi.mock('../../auth', () => ({
  useAuthContext: () => ({ user: mocks.user.value }),
  openEmailVerificationPromptUseCase: mocks.verifyEmail,
}));
vi.mock('../../../shared/hooks/usePlatformFees', async () => ({
  usePlatformFees: (await import('../../../test/platformFees')).testPlatformFees,
}));
vi.mock('../hooks/useTicketTypes', () => ({
  usePublicTicketTypes: () => ({
    ticketTypes: mocks.ticketTypes,
    loading: false,
    error: null,
    reload: mocks.reload,
  }),
}));
vi.mock('../../events', () => ({
  useEventOccurrences: () => ({ occurrences: mocks.occurrences, loading: false }),
}));
vi.mock('../hooks/useEventSalesPolicy', () => ({
  useEventSalesPolicy: () => ({ cancellationPolicy: 'moderate' }),
}));
vi.mock('../application/usecases/createTicketOrderUseCase', () => ({
  createTicketOrderUseCase: mocks.createOrder,
}));
vi.mock('../application/usecases/quoteTicketOrderUseCase', () => ({
  quoteTicketOrderUseCase: mocks.quote,
}));
vi.mock('../application/usecases/expireTicketOrderUseCase', () => ({
  expireTicketOrderUseCase: mocks.expire,
}));
vi.mock('../application/usecases/getTicketOrderPaymentStatusUseCase', () => ({
  getTicketOrderPaymentStatusUseCase: mocks.status,
}));
vi.mock('../application/usecases/createTicketOrderPaymentIntentUseCase', () => ({
  createTicketOrderPaymentIntentUseCase: mocks.intent,
}));
vi.mock('../application/usecases/confirmTicketOrderPaymentReturnUseCase', () => ({
  confirmTicketOrderPaymentReturnUseCase: vi.fn(async () => undefined),
}));

/** No lugar da tela do domínio de pagamento, que a página do anúncio entrega ao painel. */
const renderPayment: RenderPurchasePayment = ({ checkout, payNote, onSucceeded }) => (
  <div>
    {payNote}
    <button type="button" onClick={() => onSucceeded('pi_1')}>
      Pagar {checkout.quotes?.pix?.totalMinor}
    </button>
  </div>
);

const lot = (over: Partial<PublicTicketTypeProjection> = {}) =>
  ({
    id: 'tt1',
    eventId: 'ev1',
    occurrenceId: 'oc1',
    name: 'Pista',
    kind: 'paid',
    priceMinor: 8000,
    serviceFeeMode: 'pass_to_buyer',
    currency: 'BRL',
    availableQuantity: 88,
    minPerOrder: 1,
    maxPerOrder: 5,
    status: 'on_sale',
    ...over,
  }) as unknown as PublicTicketTypeProjection;

const status = (outcome: PurchasePaymentStatus['outcome']): PurchasePaymentStatus => ({
  id: 'ord-1',
  code: 'UG-7K4M-9XWR',
  outcome,
  itemId: 'ev1',
  title: 'Luau na Duna',
  totalMinor: 15000,
  expiresAt: new Date(Date.now() + 600_000).toISOString(),
  serverNow: new Date().toISOString(),
  timeZone: 'America/Fortaleza',
  city: 'Preá',
});

function setup() {
  const props = { onRequireLogin: vi.fn(), onViewTickets: vi.fn(), onViewPurchases: vi.fn() };
  const panel = () => (
    <EventTicketingPurchasePanel
      eventId="ev1"
      eventTitle="Luau na Duna"
      occurrenceId="oc1"
      renderPayment={renderPayment}
      {...props}
    />
  );
  const view = render(panel());
  return {
    ...props,
    rerender: () => view.rerender(panel()),
    text: () => (view.baseElement.textContent ?? '').replace(/\s/g, ' '),
  };
}

const press = (name: string | RegExp) =>
  act(async () => void fireEvent.click(screen.getByRole('button', { name })));
const details = () => screen.findByRole('dialog', { name: 'Seus dados' });

/** Escolhe 2 ingressos, abre "Seus dados" e aceita os termos. */
async function fillDetails() {
  await press('Aumentar quantidade de Pista');
  await press('Aumentar quantidade de Pista');
  await press('Continuar');
  const sheet = await details();
  fireEvent.click(within(sheet).getByRole('checkbox'));
  return sheet;
}
const next = (sheet: HTMLElement) =>
  act(async () => void fireEvent.click(within(sheet).getByRole('button', { name: 'Continuar' })));

describe('compra de ingressos (D56)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    window.history.replaceState(null, '');
    sessionStorage.clear();
    await i18n.changeLanguage('pt-BR');
    mocks.user.value = { uid: 'b1', displayName: 'Ana Souza', emailVerified: true };
    mocks.ticketTypes = [lot()];
    mocks.createOrder.mockResolvedValue({
      order: { id: 'ord-1', status: 'pending_payment' },
      issuedTickets: [],
    });
    mocks.intent.mockResolvedValue({
      checkout: purchaseCheckout(),
    });
    mocks.status.mockResolvedValue(status('confirming'));
  });

  it('o preço já vem com todas as taxas, desde a lista', async () => {
    mocks.ticketTypes = [
      lot(),
      lot({ id: 'tt2', name: 'Meia', priceMinor: 4000, status: 'sold_out', availableQuantity: 0 }),
    ];
    const { text } = setup();
    expect(text()).toContain('R$ 89,06 no Pix');
    expect(text()).toContain('inclui R$ 9,06 de taxas');
    expect(text()).toContain('R$ 45,55 no Pix');
    expect(screen.getByText('Esgotado')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    await press('Aumentar quantidade de Pista');
    await press('Aumentar quantidade de Pista');
    expect(text()).toContain('2 ingressos no PixR$ 178,12');
  });

  it('dos nomes ao pagamento: reserva com o nome de cada ingresso e cobra o total do servidor', async () => {
    const { onViewTickets } = setup();
    const sheet = await fillDetails();
    fireEvent.change(within(sheet).getByLabelText('Nome no ingresso 2'), {
      target: { value: 'Bia' },
    });
    await next(sheet);
    expect(mocks.createOrder.mock.calls[0]?.[0]).toMatchObject({
      occurrenceId: 'oc1',
      buyer: { name: 'Ana Souza' },
      items: [
        { ticketTypeId: 'tt1', quantity: 2, holders: [{ name: 'Ana Souza' }, { name: 'Bia' }] },
      ],
    });
    const pay = await screen.findByRole('button', { name: 'Pagar 16031' });
    mocks.status.mockResolvedValue(status('confirmed'));
    await act(async () => void fireEvent.click(pay));
    fireEvent.click(await screen.findByRole('button', { name: 'Ver ingressos' }));
    await waitFor(() => expect(onViewTickets).toHaveBeenCalledTimes(1));
    // Compra feita: a página volta ao começo, e nada fica no histórico.
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 3000 });
    expect((window.history.state as { ugSheets?: string[] } | null)?.ugSheets ?? []).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
  });

  it('voltar de "Pagar" e mudar a escolha solta os ingressos do pedido anterior', async () => {
    setup();
    await next(await fillDetails());
    await screen.findByRole('button', { name: /^Pagar \d/ });
    await press('Voltar');
    await next(await details());
    expect(mocks.expire).not.toHaveBeenCalled();
    await screen.findByRole('button', { name: /^Pagar \d/ });
    await press('Voltar');
    fireEvent.change(screen.getByLabelText('Nome no ingresso 2'), { target: { value: 'Caio' } });
    await next(await details());
    expect(mocks.expire).toHaveBeenCalledExactlyOnceWith('ord-1');
    const keys = mocks.createOrder.mock.calls.map(([sent]) => sent.idempotencyKey);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it('cupom digitado e esquecido é conferido antes; se não vale, a compra não segue', async () => {
    mocks.quote.mockRejectedValue(new ApiRequestError('PROMO_EXPIRED'));
    setup();
    const sheet = await fillDetails();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Tenho um cupom' }));
    fireEvent.change(within(sheet).getByLabelText('Cupom'), { target: { value: 'verao' } });
    await next(sheet);
    expect(mocks.quote).toHaveBeenCalledWith({
      occurrenceId: 'oc1',
      items: [{ ticketTypeId: 'tt1', quantity: 2 }],
      promoCode: 'VERAO',
    });
    expect(within(sheet).getByText('Este cupom já encerrou.')).toBeTruthy();
    expect(mocks.createOrder).not.toHaveBeenCalled();
  });

  it('cupom aplicado entra na conta e no pedido', async () => {
    mocks.quote.mockResolvedValue({
      subtotalMinor: 16000,
      discountMinor: 1600,
      serviceFeeMinor: 1440,
      totalMinor: 15840,
      promo: { code: 'DUNA10', percentage: 10 },
    });
    const { text } = setup();
    const sheet = await fillDetails();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Tenho um cupom' }));
    fireEvent.change(within(sheet).getByLabelText('Cupom'), { target: { value: 'DUNA10' } });
    await press('Aplicar');
    expect(text()).toContain('Cupom DUNA10− R$ 16,00');
    expect(text()).toContain('TotalR$ 160,31');
    await next(sheet);
    expect(mocks.createOrder.mock.calls[0]?.[0]).toMatchObject({ promoCode: 'DUNA10' });
  });

  it('esgotou enquanto a pessoa preenchia: diz o motivo e atualiza a lista', async () => {
    mocks.createOrder.mockRejectedValue(new ApiRequestError('LOT_SOLD_OUT'));
    setup();
    const sheet = await fillDetails();
    await next(sheet);
    expect(within(sheet).getByRole('alert')).toHaveTextContent(
      'Este ingresso esgotou. Escolha outro.'
    );
    expect(mocks.reload).toHaveBeenCalled();
  });

  it('sem conta: escolhe e preenche à vontade, entra só para pagar, e a compra segue sozinha', async () => {
    mocks.user.value = null;
    const { onRequireLogin, rerender } = setup();
    onRequireLogin.mockImplementation((choice) => useUIStore.getState().openLoginForChoice(choice));
    const sheet = await fillDetails();
    await next(sheet);
    expect(onRequireLogin).not.toHaveBeenCalled();
    fireEvent.change(within(sheet).getAllByRole('textbox')[0] as HTMLElement, {
      target: { value: 'Ana Souza' },
    });
    await next(sheet);
    expect(onRequireLogin).toHaveBeenCalledWith({
      kind: 'ticket',
      title: 'Luau na Duna',
      details: 'Sáb., 2 de jan. · 17:00 · 2 ingressos',
    });
    expect(mocks.createOrder).not.toHaveBeenCalled();

    mocks.user.value = { uid: 'b1', displayName: 'Outra', emailVerified: true };
    rerender();
    act(() => useUIStore.getState().closeLoginModal());
    await waitFor(() => expect(mocks.createOrder).toHaveBeenCalledTimes(1));
    expect(mocks.createOrder.mock.calls[0]?.[0]).toMatchObject({
      buyer: { name: 'Ana Souza' },
      items: [{ ticketTypeId: 'tt1', quantity: 2 }],
    });
  });

  it('compra retomada ou app recarregado: a escolha volta e segue direto para os dados', async () => {
    keepChoice('ticket-ev1', { occurrenceId: 'oc1', quantities: { tt1: 2 } });
    const { text } = setup();
    expect(text()).toContain('2 ingressos no PixR$ 178,12');
    expect(within(await details()).getByLabelText('Nome no ingresso 2')).toBeTruthy();
  });

  it('os ingressos guardados esgotaram: a pessoa escolhe outros na página', async () => {
    mocks.ticketTypes = [lot({ status: 'sold_out', availableQuantity: 0 })];
    keepChoice('ticket-ev1', { occurrenceId: 'oc1', quantities: { tt1: 2 } });
    setup();
    await act(() => new Promise((done) => setTimeout(done, 500)));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('o tempo acabou em "Pagar": volta aos dados com a mesma escolha e faz outro pedido', async () => {
    setup();
    mocks.status.mockResolvedValue(status('expired'));
    await next(await fillDetails());
    await press('Escolher ingressos de novo');
    const sheet = await details();
    expect(within(sheet).getByLabelText('Nome no ingresso 2')).toBeTruthy();
    mocks.status.mockResolvedValue(status('confirming'));
    await next(sheet);
    const [first, second] = mocks.createOrder.mock.calls.map(([sent]) => sent);
    expect(second.items).toEqual(first.items);
    expect(second.idempotencyKey).not.toBe(first.idempotencyKey);
  });

  it('e-mail ainda não confirmado: abre o aviso de confirmar, sem reservar nada', async () => {
    mocks.user.value = { uid: 'b1', displayName: 'Ana Souza', emailVerified: false };
    setup();
    await next(await fillDetails());
    expect(mocks.verifyEmail).toHaveBeenCalledTimes(1);
    expect(mocks.createOrder).not.toHaveBeenCalled();
  });

  it('inscrição gratuita: sem conta nem cupom, e os ingressos aparecem na página do evento', async () => {
    mocks.ticketTypes = [lot({ kind: 'free', priceMinor: 0 })];
    mocks.createOrder.mockResolvedValue({
      order: { id: 'ord-1', status: 'paid', totalMinor: 0, code: 'UG-7K4M-9XWR' },
      issuedTickets: [],
    });
    setup();
    const sheet = await fillDetails();
    expect(within(sheet).queryByRole('button', { name: 'Tenho um cupom' })).toBeNull();
    // Sem passo de pagar, o resumo do que se confirma aparece aqui.
    expect(within(sheet).getByRole('heading', { name: 'Luau na Duna' })).toBeTruthy();
    expect(within(sheet).getByText(/^Sáb\., 2 de jan\. · 17:00.* · 2 ingressos$/)).toBeTruthy();
    await act(
      async () =>
        void fireEvent.click(
          within(sheet).getByRole('button', { name: 'Inscrever-se gratuitamente' })
        )
    );
    expect(await screen.findByText('Inscrição confirmada')).toBeTruthy();
  });
});
