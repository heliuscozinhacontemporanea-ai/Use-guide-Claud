import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import type { StripeElementsOptions, StripePaymentElementOptions } from '@stripe/stripe-js';
import { Loader2, Lock } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResolvedTheme } from '../../../../shared/context/ThemeContext';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../../shared/i18n';
import { cn } from '../../../../shared/utils/cn';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { isStripeConfigured } from '../stripeLoader';
import { PaymentLoadFailed } from './PaymentLoadFailed';
import { STRIPE_APPEARANCE } from './stripeAppearance';
import { cardReason } from './stripeErrorReason';
import { useStripeLoad } from './useStripeLoad';

interface StripePaymentElementProps {
  clientSecret: string;
  /** `setup` salva o cartão sem cobrar agora (assinatura em período já pago). */
  intentType?: 'payment' | 'setup';
  /** O que a página de volta do banco vai mostrar. */
  returnKind: 'plan' | 'debt';
  submitLabel?: string;
  disabled?: boolean;
  onPending?: () => void;
  onSuccess?: (intentId?: string) => void;
  onError?: (message: string) => void;
}

const UNPAID = new Set(['requires_action', 'requires_payment_method']);

/** Pix primeiro para quem lê em português; quem vem de fora paga quase sempre com cartão. */
const methodOrder = (language: string) =>
  language === 'pt-BR' ? ['pix', 'card'] : ['card', 'pix'];

const paymentOptions = (language: string): StripePaymentElementOptions => ({
  layout: { type: 'accordion', radios: 'always', spacedAccordionItems: false },
  paymentMethodOrder: methodOrder(language),
});

function PaymentForm({
  intentType = 'payment',
  returnKind,
  submitLabel,
  disabled = false,
  onPending,
  onSuccess,
  onError,
}: Omit<StripePaymentElementProps, 'clientSecret'>) {
  const { t, i18n } = useTranslation();
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);

  const confirm = async () => {
    if (!stripe || !elements || disabled || submitting) {
      return;
    }
    setSubmitting(true);
    const confirmParams = {
      return_url: `${window.location.origin}/checkout/result?kind=${returnKind}`,
    };
    try {
      if (intentType === 'setup') {
        const result = await stripe.confirmSetup({
          elements,
          confirmParams,
          redirect: 'if_required',
        });
        if (result.error) {
          onError?.(cardReason(result.error) ?? t('payment.element.paymentFailed'));
          return;
        }
        onPending?.();
        onSuccess?.(result.setupIntent?.id);
        return;
      }
      const result = await stripe.confirmPayment({
        elements,
        confirmParams,
        redirect: 'if_required',
      });
      if (result.error) {
        onError?.(cardReason(result.error) ?? t('payment.element.paymentFailed'));
        return;
      }
      // QR do Pix fechado sem pagar: o formulário fica para tentar de novo.
      if (UNPAID.has(result.paymentIntent?.status ?? '')) return;
      onPending?.();
      // A confirmação final é do webhook (AGENTS.md §8.4); aqui só avisamos a tela.
      onSuccess?.(result.paymentIntent?.id);
    } catch {
      onError?.(t('payment.element.confirmFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const label =
    submitLabel ??
    (intentType === 'setup' ? t('payment.element.saveCard') : t('payment.element.payNow'));

  const button = (
    <button
      type="submit"
      disabled={!stripe || !elements || disabled || submitting}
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
          <span>{label}</span>
        </>
      )}
    </button>
  );

  return (
    <form
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void confirm();
      }}
      className="space-y-4"
    >
      <div className="p-4 rounded-card bg-surface border border-line">
        <PaymentElement options={paymentOptions(i18n.language)} />
      </div>
      {button}
    </form>
  );
}

function LoadedPaymentElement({ clientSecret, ...formProps }: StripePaymentElementProps) {
  const { t, i18n } = useTranslation();
  const theme = useResolvedTheme();
  const { load, retry } = useStripeLoad();

  if (load.status === 'failed') return <PaymentLoadFailed onRetry={retry} />;
  if (load.status === 'loading') {
    return (
      <div
        role="status"
        className="min-h-40 rounded-card bg-surface border border-line flex items-center justify-center text-ink-muted"
      >
        <Loader2 size={20} aria-hidden="true" className="animate-spin" />
        <span className="sr-only">{t('payment.element.loading')}</span>
      </div>
    );
  }

  const options: StripeElementsOptions = {
    clientSecret,
    locale: normalizeLocale(i18n.language) ?? DEFAULT_LOCALE,
    appearance: STRIPE_APPEARANCE[theme === 'light' ? 'light' : 'dark'],
  };

  return (
    <Elements key={clientSecret} stripe={load.stripe} options={options}>
      <PaymentForm {...formProps} />
    </Elements>
  );
}

/** Pagamento do parceiro: plano e dívida. Ingressos e reservas usam `PurchasePaymentForm` (D57). */
export function StripePaymentElement(props: StripePaymentElementProps) {
  const { t } = useTranslation();
  if (!isStripeConfigured) {
    return (
      <div className="p-4 rounded-card bg-warn-soft border border-warn-line text-meta text-warn">
        {t('payment.element.unavailable')}
      </div>
    );
  }
  return <LoadedPaymentElement {...props} />;
}
