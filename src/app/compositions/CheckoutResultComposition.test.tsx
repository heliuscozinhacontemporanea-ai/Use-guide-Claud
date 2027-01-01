import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigationType } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../shared/i18n';
import type { PurchaseOutcomeActions } from '../../ui/components/purchases/PurchaseOutcomeCard';
import { useUIStore } from '../../shared/stores/useUIStore';
import { CheckoutResultComposition } from './CheckoutResultComposition';

const auth = vi.hoisted(() => ({ value: { user: null as unknown, loading: true } }));
const openLoginModal = vi.hoisted(() => vi.fn());
const outcome = vi.hoisted(() => vi.fn());

vi.mock('../../domain/auth', () => ({ useAuthContext: () => auth.value }));
vi.mock('../../shared/stores/useUIStore', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../shared/stores/useUIStore')>()),
  useUI: () => ({ openLoginModal }),
}));
vi.mock('../../domain/payment', () => ({ StripePaymentElement: () => null }));
vi.mock('../../domain/ticketing', () => ({
  TicketPaymentOutcome: (props: unknown) => {
    outcome(props);
    return <p>pedido</p>;
  },
}));
vi.mock('../../domain/bookings', () => ({
  BookingPaymentOutcome: (props: unknown) => {
    outcome(props);
    return <p>reserva</p>;
  },
}));

function Address() {
  const { pathname, search } = useLocation();
  return <output data-navigation={useNavigationType()}>{pathname + search}</output>;
}

const page = (query: string) => (
  <MemoryRouter initialEntries={[`/checkout/result${query}`]}>
    <CheckoutResultComposition />
    <Address />
  </MemoryRouter>
);
const actions = () => (outcome.mock.lastCall as [{ actions: PurchaseOutcomeActions }])[0].actions;

const needsItem = (action: string) => action === 'chooseAgain' || action === 'openListing';

describe('volta do banco (D52)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    auth.value = { user: null, loading: true };
    await i18n.changeLanguage('pt-BR');
  });

  it('espera o login do aparelho antes de consultar o pagamento', () => {
    const { rerender } = render(page('?orderId=o1&payment_intent=pi_1'));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Confirmando o pagamento…');
    expect(outcome).not.toHaveBeenCalled();

    auth.value = { user: { uid: 'ana' }, loading: false };
    rerender(page('?orderId=o1&payment_intent=pi_1'));
    expect(screen.getByText('pedido')).toBeTruthy();
    expect(outcome.mock.calls.at(-1)?.[0]).toMatchObject({
      orderId: 'o1',
      returnedPaymentIntentId: 'pi_1',
      heading: 'h1',
    });
  });

  it('sem login, pede para entrar com a conta da compra', () => {
    auth.value = { user: null, loading: false };
    render(page('?orderId=o1'));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Entre para ver seu pagamento'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(openLoginModal).toHaveBeenCalled();
    expect(outcome).not.toHaveBeenCalled();
  });

  it.each([
    ['?orderId=o1', 'viewPurchase', '/?menu=tickets'],
    ['?orderId=o1', 'viewPurchases', '/?menu=purchases'],
    ['?orderId=o1', 'chooseAgain', '/eventos?item=x1&type=event'],
    ['?bookingId=b1', 'viewPurchase', '/?menu=bookings'],
    ['?bookingId=b1', 'openListing', '/?item=x1&type=item'],
  ] as const)('%s: %s leva para %s', (query, action, path) => {
    auth.value = { user: { uid: 'ana' }, loading: false };
    const { container } = render(page(query));
    act(() =>
      (actions()[action] as (itemId?: string) => void)(...(needsItem(action) ? ['x1'] : []))
    );
    expect(container.querySelector('output')?.textContent).toBe(path);
  });

  it('o @ espera o resultado da compra e só é pedido depois de a pessoa sair dele (D57)', () => {
    vi.useFakeTimers();
    auth.value = { user: { uid: 'ana' }, loading: false };
    const { unmount } = render(page('?orderId=o1'));
    expect(useUIStore.getState().usernameWaits).toBe(true);
    unmount();
    act(() => vi.advanceTimersByTime(2_000));
    expect(useUIStore.getState().usernameWaits).toBe(false);
    vi.useRealTimers();
  });

  it('compra já reembolsada sai para Compras sem deixar esta página no voltar', () => {
    auth.value = { user: { uid: 'ana' }, loading: false };
    const { container } = render(page('?orderId=o1'));
    act(() => actions().viewPurchases({ leaving: true }));
    expect(container.querySelector('output')?.dataset.navigation).toBe('REPLACE');
  });
});
