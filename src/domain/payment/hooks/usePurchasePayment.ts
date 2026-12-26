import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { priceMethodsFor } from '../../../shared/utils/platformFees';
import type { PaymentQuote } from '../../../shared/utils/purchaseCheckout';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import type { PurchasePaymentFormProps } from '../../../ui/components/purchases/PurchaseOutcomeView';
import { openBankStepUseCase } from '../application/usecases/openBankStepUseCase';
import type { CardTokenResult } from '../types/purchasePayment';
import { declineReasonOf } from '../utils/declineText';

/** Apple Pay e Google Pay são um cartão guardado: só o botão de pagar muda. */
export type PayChoice = 'pix' | 'card' | 'wallet';

/** Total maior do que o que a pessoa viu, à espera do "sim" dela (D57). */
export interface TotalToConfirm extends PaymentQuote {
  foreignCard: boolean;
  /** O cartão já lido; na carteira, o aparelho autoriza de novo, com o valor novo. */
  tokenId?: string;
}

const EMPTY_QUOTE: PaymentQuote = { transactionFeeMinor: 0, totalMinor: 0 };
/** Recusas da nossa API que a tela explica; as outras são falha de rede ou do servidor. */
const EXPLAINED = new Set(['PIX_UNAVAILABLE', 'PAYMENT_NOT_STARTED']);

/** A forma escolhida, o total dela e o toque em "Pagar"; quem confirma a compra é o webhook. */
export function usePurchasePayment({
  checkout,
  pay,
  onSucceeded,
  onFailed,
}: Pick<PurchasePaymentFormProps, 'checkout' | 'pay' | 'onSucceeded' | 'onFailed'>) {
  const { t, i18n } = useTranslation();
  const { quotes } = checkout;
  const methods = priceMethodsFor(i18n.language, Boolean(quotes?.pix));
  const [choice, setChoice] = useState<PayChoice>(methods[0] ?? 'card');
  const [toConfirm, setToConfirm] = useState<TotalToConfirm | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const chosen = (choice === 'pix' ? quotes?.pix : quotes?.card) ?? EMPTY_QUOTE;
  const quote = toConfirm ?? chosen;

  const fail = (code: string | null) => onFailed(t(`checkout.declined.${declineReasonOf(code)}`));

  const charge = async (tokenId: string | null) => {
    const result = await pay({
      method: tokenId ? { type: 'card', confirmationTokenId: tokenId } : { type: 'pix' },
      acceptedTotalMinor: quote.totalMinor,
      attemptKey: crypto.randomUUID(),
    });
    if (result.outcome === 'total_changed') {
      const { foreignCard, transactionFeeMinor, totalMinor } = result;
      return setToConfirm({
        foreignCard,
        transactionFeeMinor,
        totalMinor,
        ...(choice === 'card' && tokenId ? { tokenId } : {}),
      });
    }
    // O cartão lido só serve para uma cobrança: daqui em diante, outro toque lê de novo.
    setToConfirm(null);
    if (result.status === 'declined') return fail(result.declineCode);
    if (result.status !== 'requires_action' || !result.clientSecret) {
      return onSucceeded(result.paymentIntentId);
    }
    const step = await openBankStepUseCase(result.clientSecret);
    if (step.state === 'done') onSucceeded(step.paymentIntentId);
    else if (step.state === 'failed') fail(step.code);
  };

  /** `readCard`: lê o cartão agora, quando a forma escolhida é cartão ou carteira. */
  const submit = async (readCard?: () => Promise<CardTokenResult>) => {
    if (submitting) return;
    setSubmitting(true);
    onFailed(null);
    try {
      let tokenId: string | null = toConfirm?.tokenId ?? null;
      if (choice !== 'pix' && !tokenId) {
        const card = readCard ? await readCard() : { message: null };
        if (!('tokenId' in card)) {
          // Nulo: o erro já está no campo. Vazio: sem texto que ajude quem paga.
          if (card.message !== null) onFailed(card.message || t('payment.element.paymentFailed'));
          return;
        }
        tokenId = card.tokenId;
      }
      await charge(tokenId);
    } catch (error: unknown) {
      setToConfirm(null);
      const code = stableErrorCode(error);
      if (EXPLAINED.has(code)) fail(code);
      else onFailed(t('payment.element.confirmFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return {
    methods,
    choice,
    choose: (next: PayChoice) => {
      onFailed(null);
      setChoice(next);
    },
    /** Taxa e total da forma escolhida, ou os do cartão de fora à espera do "sim". */
    quote,
    chosen,
    toConfirm,
    giveUpTotal: () => setToConfirm(null),
    submitting,
    submit,
  };
}
