import { Loader2, Lock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import type { PurchasePaymentFormProps } from '../../../../ui/components/purchases/PurchaseOutcomeView';
import { PurchaseSummaryCard } from '../../../../ui/components/purchases/PurchaseSummaryCard';
import { PurchaseTerms } from '../../../../ui/components/purchases/PurchaseTerms';
import { StickyBar } from '../../../../ui/components/StickyBar';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { PaymentLoadFailed } from '../../adapters/ui/PaymentLoadFailed';
import { type CardFieldsHandle, StripeCardFields } from '../../adapters/ui/StripeCardFields';
import { type AvailableWallets, StripeWalletButton } from '../../adapters/ui/StripeWalletButton';
import { useStripeLoad } from '../../adapters/ui/useStripeLoad';
import { usePurchasePayment } from '../../hooks/usePurchasePayment';
import { PayChoiceGroup } from './PayChoiceGroup';
import { TotalToConfirmNotice } from './TotalToConfirmNotice';

/** O novo total fica na tela este tempo antes de aceitar o toque: o segundo de um toque duplo não o paga. */
const READ_TOTAL_MS = 1_000;

/**
 * Página de pagar de um ingresso ou de uma reserva (D57): a conta da forma escolhida, Pix, cartão ou a
 * carteira do aparelho, e o total confirmado de novo quando o cartão custa mais.
 */
export function PurchasePaymentForm({
  checkout,
  deadlineAt,
  payNote,
  ...actions
}: PurchasePaymentFormProps) {
  const { t, i18n } = useTranslation();
  const { load, retry } = useStripeLoad();
  const payment = usePurchasePayment({ checkout, ...actions });
  const { choice, chosen, quote, submitting, toConfirm } = payment;
  const { quotes } = checkout;
  const card = useRef<CardFieldsHandle>(null);
  const [cardOpened, setCardOpened] = useState(choice === 'card');
  const [wallets, setWallets] = useState<AvailableWallets>();
  const [readable, setReadable] = useState(true);

  useEffect(() => {
    if (!toConfirm) return;
    setReadable(false);
    const timer = setTimeout(() => setReadable(true), READ_TOTAL_MS);
    return () => clearTimeout(timer);
  }, [toConfirm]);

  // Já paga ou grátis: quem abre o formulário só faz isso com valor a cobrar.
  if (!quotes) return null;

  const summary = (
    <PurchaseSummaryCard
      checkout={checkout}
      method={choice === 'pix' ? 'pix' : 'card'}
      quote={quote}
    />
  );
  if (load.status !== 'ready') {
    return (
      <>
        {summary}
        {load.status === 'failed' ? (
          <PaymentLoadFailed holdKept onRetry={retry} />
        ) : (
          <div
            role="status"
            className="min-h-40 rounded-card bg-surface border border-line flex items-center justify-center text-ink-muted"
          >
            <Loader2 size={20} aria-hidden="true" className="animate-spin" />
            <span className="sr-only">{t('payment.element.loading')}</span>
          </div>
        )}
        <PurchaseTerms checkout={checkout} />
      </>
    );
  }

  const payWithWallet = choice === 'wallet';
  return (
    <>
      {summary}
      {toConfirm ? (
        <TotalToConfirmNotice total={toConfirm} previousFeeMinor={chosen.transactionFeeMinor} />
      ) : (
        <PayChoiceGroup
          quotes={quotes}
          methods={payment.methods}
          wallets={wallets}
          deadlineAt={deadlineAt}
          value={choice}
          disabled={submitting}
          onChange={(next) => {
            if (next === 'card') setCardOpened(true);
            payment.choose(next);
          }}
        />
      )}
      {cardOpened && (
        <StripeCardFields
          ref={card}
          amountMinor={quotes.card.totalMinor}
          hidden={choice !== 'card' || toConfirm !== null}
        />
      )}
      <PurchaseTerms checkout={checkout} />
      <StickyBar className="space-y-2">
        {payNote}
        <StripeWalletButton
          amountMinor={payWithWallet ? quote.totalMinor : quotes.card.totalMinor}
          hidden={!payWithWallet}
          onAvailable={setWallets}
          onToken={(result) => void payment.submit(() => Promise.resolve(result))}
        />
        {!payWithWallet && (
          <button
            type="button"
            disabled={submitting || !readable}
            onClick={() =>
              void payment.submit(
                () => card.current?.createToken() ?? Promise.resolve({ message: null })
              )
            }
            className={cn(BUTTON_PRIMARY, 'w-full min-h-12 flex justify-center items-center gap-2')}
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                <span>{t('payment.element.processing')}</span>
              </>
            ) : (
              <>
                <Lock size={16} aria-hidden="true" />
                <span>
                  {t('purchaseOutcome.pay', {
                    amount: formatMoneyMinor(quote.totalMinor, i18n.language),
                  })}
                </span>
              </>
            )}
          </button>
        )}
        {toConfirm && (
          <button
            type="button"
            disabled={submitting}
            onClick={payment.giveUpTotal}
            className={cn(BUTTON_SECONDARY, 'w-full min-h-12')}
          >
            {t('checkout.foreignCard.other')}
          </button>
        )}
      </StickyBar>
    </>
  );
}
