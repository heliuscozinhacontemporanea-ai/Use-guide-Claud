import { act, fireEvent, render, screen } from '@testing-library/react';
import { type Ref, useImperativeHandle } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import { purchaseCheckout } from '../../../../test/purchaseCheckout';
import type { PayPurchaseResult } from '../../../../shared/utils/purchaseCheckout';
import type { CardTokenResult } from '../../types/purchasePayment';

const m = vi.hoisted(() => ({
  load: { status: 'ready' as string },
  retry: vi.fn(),
  createToken: vi.fn(),
  bankStep: vi.fn(),
  wallets: null as null | { applePay: boolean; googlePay: boolean },
}));
vi.mock('../../adapters/ui/useStripeLoad', () => ({
  useStripeLoad: () => ({ load: m.load, retry: m.retry }),
}));
vi.mock('../../adapters/ui/StripeCardFields', () => ({
  StripeCardFields: ({ hidden, ref }: { hidden: boolean; ref: Ref<unknown> }) => {
    useImperativeHandle(ref, () => ({ createToken: m.createToken }));
    return <p data-testid="card">{hidden ? 'campos escondidos' : 'campos do cartão'}</p>;
  },
}));
vi.mock('../../adapters/ui/StripeWalletButton', () => ({
  StripeWalletButton: (props: {
    hidden: boolean;
    amountMinor: number;
    onAvailable: (wallets: NonNullable<typeof m.wallets>) => void;
    onToken: (result: CardTokenResult) => void;
  }) => (
    <>
      <button type="button" onClick={() => m.wallets && props.onAvailable(m.wallets)}>
        aparelho
      </button>
      {!props.hidden && (
        <button type="button" onClick={() => props.onToken({ tokenId: 'ctoken_wallet' })}>
          carteira {props.amountMinor}
        </button>
      )}
    </>
  ),
}));
vi.mock('../../application/usecases/openBankStepUseCase', () => ({
  openBankStepUseCase: m.bankStep,
}));

import { PurchasePaymentForm } from './PurchasePaymentForm';

type Submitted = Extract<PayPurchaseResult, { outcome: 'submitted' }>;
const submitted = (status: Submitted['status'], extra: Partial<Submitted> = {}): Submitted => ({
  outcome: 'submitted',
  paymentIntentId: 'pi_1',
  status,
  clientSecret: null,
  declineCode: null,
  ...extra,
});
const FOREIGN: PayPurchaseResult = {
  outcome: 'total_changed',
  foreignCard: true,
  transactionFeeMinor: 1_055,
  totalMinor: 16_895,
};

const actions = { pay: vi.fn(), onSucceeded: vi.fn(), onFailed: vi.fn() };

function renderForm(checkout = purchaseCheckout()) {
  return render(
    <PurchasePaymentForm
      checkout={checkout}
      deadlineAt={Date.now() + 9.5 * 60_000}
      payNote={<p>Ingressos guardados</p>}
      {...actions}
    />
  );
}

const press = async (name: string | RegExp) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};
const pick = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }));

describe('PurchasePaymentForm: pagar um ingresso ou uma reserva (D57)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    vi.clearAllMocks();
    m.load = { status: 'ready' };
    m.wallets = null;
    m.createToken.mockResolvedValue({ tokenId: 'ctoken_1' });
    actions.pay.mockResolvedValue(submitted('succeeded'));
  });

  it('em português o Pix vem escolhido, com o total de cada forma e o prazo do código', () => {
    renderForm();
    const [pix, card] = screen.getAllByRole('radio');
    expect(pix).toBeChecked();
    expect(pix?.closest('label')?.textContent).toMatch(/Pix.*10 minutos.*R\$\s160,31/);
    expect(card?.closest('label')?.textContent).toMatch(/Cartão.*à vista.*R\$\s165,39/);
    expect(screen.queryByTestId('card')).toBeNull();
    expect(screen.getByRole('button', { name: /Pagar R\$\s160,31/ })).toBeEnabled();
    expect(screen.getByText('Taxa de transação no Pix')).toBeTruthy();
    expect(screen.getByText('Ingressos guardados')).toBeTruthy();
  });

  it('em francês o cartão vem primeiro; serviço longe demais para o Pix só mostra o cartão', async () => {
    await i18n.changeLanguage('fr');
    const { unmount } = renderForm();
    expect(screen.getByTestId('card').textContent).toBe('campos do cartão');
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    unmount();
    const card = { transactionFeeMinor: 699, totalMinor: 16539 };
    renderForm(purchaseCheckout({ quotes: { pix: null, card } }));
    expect(screen.getAllByRole('radio')).toHaveLength(1);
  });

  it('Pix: manda o total que a pessoa viu, abre o QR e avisa quando o pagamento entrou', async () => {
    actions.pay.mockResolvedValue(submitted('requires_action', { clientSecret: 'pi_1_secret' }));
    m.bankStep.mockResolvedValue({ state: 'done', paymentIntentId: 'pi_1' });
    renderForm();
    await press(/Pagar R\$\s160,31/);
    expect(actions.pay).toHaveBeenCalledWith({
      method: { type: 'pix' },
      acceptedTotalMinor: 16_031,
      attemptKey: expect.stringMatching(/^[A-Za-z0-9-]{8,64}$/),
    });
    expect(m.bankStep).toHaveBeenCalledWith('pi_1_secret');
    expect(actions.onSucceeded).toHaveBeenCalledWith('pi_1');
  });

  it('QR fechado sem pagar deixa a página aberta, sem erro', async () => {
    actions.pay.mockResolvedValue(submitted('requires_action', { clientSecret: 'pi_1_secret' }));
    m.bankStep.mockResolvedValue({ state: 'left' });
    renderForm();
    await press(/Pagar/);
    expect(actions.onSucceeded).not.toHaveBeenCalled();
    expect(actions.onFailed.mock.calls).toEqual([[null]]);
    expect(screen.getByRole('button', { name: /Pagar/ })).toBeEnabled();
  });

  it('trocar para o cartão muda a taxa, o total e o botão; o que foi digitado não se perde', async () => {
    renderForm();
    pick(/Cartão/);
    expect(screen.getByText('Taxa de transação no cartão')).toBeTruthy();
    await press(/Pagar R\$\s165,39/);
    expect(actions.pay).toHaveBeenCalledWith(
      expect.objectContaining({
        method: { type: 'card', confirmationTokenId: 'ctoken_1' },
        acceptedTotalMinor: 16_539,
      })
    );
    expect(actions.onSucceeded).toHaveBeenCalledWith('pi_1');
    pick(/Pix/);
    expect(screen.getByTestId('card').textContent).toBe('campos escondidos');
  });

  it('cartão de fora: nada é cobrado até a pessoa aceitar o novo total, e o segundo toque espera a leitura', async () => {
    vi.useFakeTimers();
    try {
      actions.pay.mockResolvedValueOnce(FOREIGN);
      renderForm();
      pick(/Cartão/);
      await press(/Pagar R\$\s165,39/);
      expect(actions.onSucceeded).not.toHaveBeenCalled();
      const notice = screen.getByRole('alert');
      expect(notice).toHaveFocus();
      expect(notice.textContent).toMatch(
        /Cartão de fora do Brasil.*passa de R\$\s6,99 para R\$\s10,55/
      );
      expect(screen.queryByRole('radio')).toBeNull();
      const confirm = screen.getByRole('button', { name: /Pagar R\$\s168,95/ });
      expect(confirm).toBeDisabled();
      act(() => vi.advanceTimersByTime(1_000));
      expect(confirm).toBeEnabled();

      await press(/Pagar R\$\s168,95/);
      // O mesmo cartão já lido, agora com o total novo aceito.
      expect(m.createToken).toHaveBeenCalledTimes(1);
      expect(actions.pay).toHaveBeenLastCalledWith(
        expect.objectContaining({
          method: { type: 'card', confirmationTokenId: 'ctoken_1' },
          acceptedTotalMinor: 16_895,
        })
      );
      expect(actions.onSucceeded).toHaveBeenCalledWith('pi_1');
    } finally {
      vi.useRealTimers();
    }
  });

  it('"Usar outro meio" volta às formas de pagar, com o total de antes', async () => {
    actions.pay.mockResolvedValueOnce(FOREIGN);
    renderForm();
    pick(/Cartão/);
    await press(/Pagar/);
    await press('Usar outro meio');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('button', { name: /Pagar R\$\s165,39/ })).toBeTruthy();
  });

  it('recusa do banco vira um texto que ajuda; depois dela, o cartão é lido de novo', async () => {
    actions.pay.mockResolvedValue(submitted('declined', { declineCode: 'insufficient_funds' }));
    renderForm();
    pick(/Cartão/);
    await press(/Pagar/);
    expect(actions.onFailed).toHaveBeenLastCalledWith(
      'O cartão está sem limite ou saldo para este valor. Tente outro cartão ou pague com Pix.'
    );
    await press(/Pagar/);
    expect(m.createToken).toHaveBeenCalledTimes(2);
  });

  it('erro no campo do cartão não cobra nem repete o aviso que o campo já mostra', async () => {
    m.createToken.mockResolvedValue({ message: null });
    renderForm();
    pick(/Cartão/);
    await press(/Pagar/);
    expect(actions.pay).not.toHaveBeenCalled();
    expect(actions.onFailed.mock.calls.every(([text]) => text === null)).toBe(true);
  });

  it('sem internet no meio do pagamento, avisa para conferir antes de tentar de novo', async () => {
    actions.pay.mockRejectedValue(new Error('Failed to fetch'));
    renderForm();
    await press(/Pagar/);
    expect(actions.onFailed).toHaveBeenLastCalledWith(i18n.t('payment.element.confirmFailed'));
    expect(screen.getByRole('button', { name: /Pagar/ })).toBeEnabled();
  });

  it('Apple Pay aparece quando o aparelho tem, com o botão dele no lugar do "Pagar"', async () => {
    m.wallets = { applePay: true, googlePay: false };
    renderForm();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    await press('aparelho');
    pick(/Apple Pay/);
    expect(screen.queryByRole('button', { name: /^Pagar/ })).toBeNull();
    await press('carteira 16539');
    expect(actions.pay).toHaveBeenCalledWith(
      expect.objectContaining({
        method: { type: 'card', confirmationTokenId: 'ctoken_wallet' },
      })
    );
  });

  it('carteira com cartão de fora: o aparelho autoriza de novo, já com o total novo', async () => {
    m.wallets = { applePay: false, googlePay: true };
    actions.pay.mockResolvedValueOnce(FOREIGN);
    renderForm();
    await press('aparelho');
    pick(/Google Pay/);
    await press('carteira 16539');
    await press('carteira 16895');
    expect(actions.pay).toHaveBeenLastCalledWith(
      expect.objectContaining({ acceptedTotalMinor: 16_895 })
    );
  });

  it('Stripe.js que não carregou: o resumo fica, com "Tentar de novo"', async () => {
    m.load = { status: 'failed' };
    renderForm();
    expect(screen.getByText('A sua vaga continua guardada até o tempo acabar.')).toBeTruthy();
    await press('Tentar de novo');
    expect(m.retry).toHaveBeenCalled();
    expect(screen.queryByRole('radio')).toBeNull();
  });
});
