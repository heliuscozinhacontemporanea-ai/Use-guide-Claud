import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  PaymentOutcome,
  PurchasePaymentStatus,
} from '../../../shared/hooks/usePaymentOutcome';
import { i18n } from '../../../shared/i18n';
import { purchaseCheckout } from '../../../test/purchaseCheckout';
import {
  PurchaseOutcomeView,
  type PurchasePaymentFormProps,
  type PurchasePaymentSource,
} from './PurchaseOutcomeView';

const ID = 'ord_1234567890';
const PAYMENT = { clientSecret: 'cs_1', checkout: purchaseCheckout() };

function status(outcome: PaymentOutcome, minutesLeft = 10): PurchasePaymentStatus {
  const now = Date.now();
  return {
    id: ID,
    code: 'UG-7K4M-9XWR',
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
  props: Partial<{
    startPaying: boolean;
    heading: 'h1';
    onPayingChange: (paying: boolean) => void;
    onFinal: () => void;
  }> = {}
) {
  const load = vi.fn(async () => first);
  const source = {
    load,
    resume: vi.fn<PurchasePaymentSource['resume']>(async () => PAYMENT),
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
      source={source}
      actions={actions}
      renderForm={(next) => {
        form = next;
        return (
          <div>
            <p>formulário {next.submitLabel}</p>
            {next.payNote}
          </div>
        );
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
    expect(screen.getByText('UG-7K4M-9XWR')).toBeTruthy();
    await click('Ver ingressos');
    expect(actions.viewPurchase).toHaveBeenCalled();
  });

  it('na página "Pagar", o resultado vem para a vista e a página fica sabendo', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const onPayingChange = vi.fn();
    const onFinal = vi.fn();
    const { load } = setup(status('confirming'), { startPaying: true, onPayingChange, onFinal });
    await wait();
    scroll.mockClear();
    load.mockImplementation(async () => status('confirmed'));
    await wait(10_000);
    expect(screen.getByText('Pagamento confirmado')).toBeTruthy();
    expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });
    expect(onPayingChange.mock.calls).toEqual([[true], [false]]);
    expect(onFinal).toHaveBeenCalledTimes(1);
  });

  it('na página própria não mexe na rolagem', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    setup(status('confirmed'), { heading: 'h1' });
    await wait();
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
    // O total é o do resumo que o servidor montou, igual ao que o Stripe cobra.
    expect(screen.getByText(/formulário Pagar R\$\s?150,00/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Luau na Duna' })).toBeTruthy();
    expect(screen.getByRole('timer')).toHaveTextContent('Ingressos guardados por 10:00');
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Pagar' }));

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

  it('na volta do banco, o formulário tem título próprio e um jeito de sair', async () => {
    setup(status('declined'), { heading: 'h1' });
    await wait();
    await click('Tentar de novo');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Pagar');
    await click('Fechar');
    expect(screen.queryByText(/formulário/)).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Pagamento não aprovado');
  });

  it('na página "Pagar", quem volta usa o "<" do topo', async () => {
    setup(status('confirming'), { startPaying: true });
    await wait();
    expect(screen.getByText(/formulário/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Fechar' })).toBeNull();
  });

  it('sem conseguir abrir o pagamento, avisa e tenta de novo; reserva fala em reserva', async () => {
    const load = vi.fn(async () => status('declined'));
    const resume = vi
      .fn<PurchasePaymentSource['resume']>()
      .mockRejectedValueOnce(new Error('503'))
      .mockResolvedValue(PAYMENT);
    const source = { load, resume, expire: vi.fn(async () => undefined) };
    render(
      <PurchaseOutcomeView
        copy="booking"
        source={source}
        startPaying
        actions={{
          viewPurchase: vi.fn(),
          viewPurchases: vi.fn(),
          openListing: vi.fn(),
          chooseAgain: vi.fn(),
        }}
        renderForm={({ payNote }) => <div>formulário{payNote}</div>}
      />
    );
    await wait();
    expect(screen.getByText('Não foi possível abrir o pagamento')).toBeTruthy();
    await click('Tentar de novo');
    expect(screen.getByText('formulário')).toBeTruthy();
    expect(screen.getByRole('timer')).toHaveTextContent('Vagas guardadas por');
  });
});
