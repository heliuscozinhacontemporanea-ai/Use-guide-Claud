import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  PaymentOutcome,
  PurchasePaymentStatus,
} from '../../../shared/hooks/usePaymentOutcome';
import { i18n } from '../../../shared/i18n';
import {
  PurchaseOutcomeView,
  type PurchasePaymentFormProps,
  type PurchasePaymentSource,
} from './PurchaseOutcomeView';

const ID = 'ord_1234567890';

function status(outcome: PaymentOutcome, minutesLeft = 10): PurchasePaymentStatus {
  const now = Date.now();
  return {
    id: ID,
    outcome,
    itemId: 'ev_1',
    title: 'Luau na Duna',
    totalMinor: 10600,
    expiresAt: new Date(now + minutesLeft * 60_000).toISOString(),
    serverNow: new Date(now).toISOString(),
    timeZone: 'America/Fortaleza',
    city: 'Preá',
  };
}

function setup(
  first: PurchasePaymentStatus,
  props: Partial<{ startPaying: boolean; framed: boolean; heading: 'h1' }> = {}
) {
  const load = vi.fn(async () => first);
  const source = {
    load,
    resume: vi.fn<PurchasePaymentSource['resume']>(async () => ({ clientSecret: 'cs_1' })),
    expire: vi.fn(async () => undefined),
    settle: vi.fn(),
  };
  const actions = {
    viewPurchase: vi.fn(),
    viewPurchases: vi.fn(),
    openListing: vi.fn(),
    chooseAgain: vi.fn(),
    secondary: { label: 'Voltar ao início', onAction: vi.fn() },
  };
  let form: PurchasePaymentFormProps | undefined;
  render(
    <PurchaseOutcomeView
      copy="tickets"
      code="ord_1234"
      source={source}
      actions={actions}
      renderForm={(next) => {
        form = next;
        return <p>formulário {next.submitLabel}</p>;
      }}
      {...props}
    />
  );
  return { source, load, actions, form: () => form as PurchasePaymentFormProps };
}

const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const click = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
  await wait();
};

describe('PurchaseOutcomeView (D52)', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-22T12:00:00.000Z'));
    await i18n.changeLanguage('pt-BR');
  });
  afterEach(() => vi.useRealTimers());

  it('confirmando não mostra botão de ingressos; quando confirma, a tela muda sozinha', async () => {
    const { load, actions } = setup(status('confirming'));
    await wait();
    expect(screen.getByRole('heading', { name: 'Confirmando o pagamento…' })).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    load.mockImplementation(async () => status('confirmed'));
    await wait(3_000);
    expect(screen.getByRole('heading', { name: 'Pagamento confirmado' })).toBeTruthy();
    expect(screen.getByText('Luau na Duna')).toBeTruthy();
    expect(screen.getByText('#ord_1234')).toBeTruthy();
    await click('Ver ingressos');
    expect(actions.viewPurchase).toHaveBeenCalled();
  });

  it('dentro de um anúncio, usa o cartão que já existe e traz o resultado para a vista', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { load } = setup(status('confirming'), { startPaying: true, framed: false });
    await wait();
    scroll.mockClear();
    load.mockImplementation(async () => status('confirmed'));
    await wait(10_000);
    expect(screen.getByText('Pagamento confirmado').closest('.glassmorphism')).toBeNull();
    expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });
  });

  it('na página própria não mexe na rolagem', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    setup(status('confirmed'), { heading: 'h1' });
    await wait();
    expect(screen.getByText('Pagamento confirmado').closest('.glassmorphism')).not.toBeNull();
    expect(scroll).not.toHaveBeenCalled();
  });

  it('banco demorando: diz que avisa e leva para Compras', async () => {
    const { actions } = setup(status('confirming', 60));
    await wait(2 * 60_000 + 3_000);
    expect(screen.getByText('O pagamento ainda não foi confirmado')).toBeTruthy();
    await click('Ver minhas compras');
    expect(actions.viewPurchases).toHaveBeenCalled();
  });

  it('recusado: diz até quando a vaga fica guardada e tenta de novo na mesma compra', async () => {
    const { source, load, form } = setup(status('declined'));
    await wait();
    expect(
      screen.getByText(/nada foi cobrado. Seus ingressos ficam guardados até 09:10/)
    ).toBeTruthy();
    await click('Tentar de novo');
    expect(source.resume).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/formulário Pagar R\$\s?106,00/)).toBeTruthy();
    expect(document.activeElement).toHaveTextContent('Concluir pagamento do pedido #ord_1234');

    act(() => form().onFailed('Cartão recusado'));
    expect(screen.getByRole('alert')).toHaveTextContent('Cartão recusado');

    load.mockImplementation(async () => status('confirming'));
    act(() => form().onSucceeded('pi_1'));
    await wait();
    expect(source.settle).toHaveBeenCalledWith('pi_1');
    expect(screen.getByText('Confirmando o pagamento…')).toBeTruthy();
  });

  it('prazo acaba com o formulário aberto: fecha o formulário, devolve a vaga e oferece escolher de novo', async () => {
    const { source, load, actions } = setup(status('confirming', 1), { startPaying: true });
    await wait();
    expect(screen.getByText(/formulário/)).toBeTruthy();
    load.mockImplementation(async () => status('expired', 0));
    await wait(61_000);
    expect(screen.queryByText(/formulário/)).toBeNull();
    expect(screen.getByText('O tempo para pagar acabou')).toBeTruthy();
    expect(
      screen.getByText('Nada foi cobrado, e os ingressos voltaram para a venda.')
    ).toBeTruthy();
    expect(source.expire).toHaveBeenCalledTimes(1);
    await click('Escolher ingressos de novo');
    expect(actions.chooseAgain).toHaveBeenCalledWith('ev_1');
  });

  it('QR do Pix pago no app do banco: a tela confirma mesmo com o formulário aberto', async () => {
    const { load } = setup(status('confirming'), { startPaying: true });
    await wait();
    load.mockImplementation(async () => status('confirmed'));
    await wait(10_000);
    expect(screen.queryByText(/formulário/)).toBeNull();
    expect(screen.getByText('Pagamento confirmado')).toBeTruthy();
  });

  it('pagamento depois do prazo: valor devolvido e caminho para o evento', async () => {
    const { actions } = setup(status('late_refund', 0));
    await wait();
    expect(screen.getByText(/A devolução de R\$\s?106,00 foi pedida/)).toBeTruthy();
    await click('Ver o evento');
    expect(actions.openListing).toHaveBeenCalledWith('ev_1');
    await click('Voltar ao início');
    expect(actions.secondary.onAction).toHaveBeenCalled();
  });

  it('compra que seguiu outro caminho leva para Compras', async () => {
    const { actions } = setup(status('closed'));
    await wait();
    expect(actions.viewPurchases).toHaveBeenCalledExactlyOnceWith({ leaving: true });
  });

  it('fechar o formulário aberto em Compras volta para Compras', async () => {
    const { actions } = setup(status('confirming'), { startPaying: true });
    await wait();
    await click('Fechar');
    expect(actions.viewPurchases).toHaveBeenCalledTimes(1);
  });

  it('sem conseguir abrir o pagamento, avisa e tenta de novo; reserva fala em reserva', async () => {
    const load = vi.fn(async () => status('declined'));
    const resume = vi
      .fn<PurchasePaymentSource['resume']>()
      .mockRejectedValueOnce(new Error('503'))
      .mockResolvedValue({ clientSecret: 'cs_1' });
    const source = { load, resume, expire: vi.fn(async () => undefined) };
    render(
      <PurchaseOutcomeView
        copy="booking"
        code="ord_1234"
        source={source}
        startPaying
        actions={{
          viewPurchase: vi.fn(),
          viewPurchases: vi.fn(),
          openListing: vi.fn(),
          chooseAgain: vi.fn(),
        }}
        renderForm={() => <p>formulário</p>}
      />
    );
    await wait();
    expect(screen.getByText('Não foi possível abrir o pagamento')).toBeTruthy();
    await click('Tentar de novo');
    expect(screen.getByText('formulário')).toBeTruthy();
    expect(screen.getByText('Concluir pagamento da reserva #ord_1234')).toBeTruthy();
  });
});
