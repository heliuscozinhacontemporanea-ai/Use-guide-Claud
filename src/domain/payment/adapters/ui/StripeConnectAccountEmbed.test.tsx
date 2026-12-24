import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Events = { onLoaderStart: () => void; onLoadError: () => void };
const m = vi.hoisted(() => ({ events: null as Events | null }));
vi.mock('../stripeConnectAdapter', () => ({ createStripeConnectInstance: () => ({}) }));
vi.mock('@stripe/react-connect-js', () => {
  const screenOf = (name: string) => (props: Events) => {
    m.events = props;
    return <p>{name}</p>;
  };
  return {
    ConnectComponentsProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    ConnectAccountManagement: screenOf('conta'),
    ConnectAccountOnboarding: screenOf('cadastro'),
    ConnectBalances: screenOf('saldos'),
    ConnectPayments: screenOf('pagamentos'),
    ConnectPayouts: screenOf('repasses'),
  };
});

import { type ConnectSection, StripeConnectAccountEmbed } from './StripeConnectAccountEmbed';

const onLoadFailed = vi.fn();
const embed = (section: ConnectSection) => (
  <StripeConnectAccountEmbed
    publishableKey="pk_test"
    accountKey="k1"
    fetchClientSecret={() => Promise.resolve('secret')}
    section={section}
    theme="light"
    locale="pt-BR"
    onOnboardingExit={vi.fn()}
    loading={<p>carregando</p>}
    onLoadFailed={onLoadFailed}
  />
);

describe('StripeConnectAccountEmbed', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    onLoadFailed.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it('mostra o carregamento até o Stripe desenhar, e de novo ao trocar de seção', () => {
    const { rerender } = render(embed('account'));
    expect(screen.getByText('carregando')).toBeInTheDocument();
    act(() => m.events?.onLoaderStart());
    expect(screen.queryByText('carregando')).toBeNull();
    rerender(embed('payouts'));
    expect(screen.getByText('carregando')).toBeInTheDocument();
    act(() => m.events?.onLoaderStart());
    vi.advanceTimersByTime(60_000);
    expect(onLoadFailed).not.toHaveBeenCalled();
  });

  it('sem resposta em 20 s, avisa que não abriu', () => {
    render(embed('account'));
    vi.advanceTimersByTime(19_000);
    expect(onLoadFailed).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1_500);
    expect(onLoadFailed).toHaveBeenCalledOnce();
  });

  it('erro do próprio Stripe avisa na hora', () => {
    render(embed('balances'));
    act(() => m.events?.onLoadError());
    expect(onLoadFailed).toHaveBeenCalledOnce();
  });
});
