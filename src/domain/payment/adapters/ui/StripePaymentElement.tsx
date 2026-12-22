import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import type { StripeElementsOptions } from '@stripe/stripe-js';
import { Loader2, Lock } from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResolvedTheme } from '../../../../shared/context/ThemeContext';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../../shared/i18n';
import { cn } from '../../../../shared/utils/cn';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { isStripeConfigured } from '../stripeLoader';
import { PaymentLoadFailed } from './PaymentLoadFailed';
import { useStripeLoad } from './useStripeLoad';

interface StripePaymentElementProps {
  clientSecret: string;
  orderId: string;
  /** `setup` salva o cartão sem cobrar agora (assinatura em período já pago). */
  intentType?: 'payment' | 'setup';
  /** Página de retorno do Stripe: pedido de ingresso (padrão), plano, reserva (`orderId` = ID da reserva) ou dívida do parceiro. */
  returnKind?: 'ticket_order' | 'plan' | 'booking' | 'debt';
  submitLabel?: string;
  disabled?: boolean;
  /** Reserva ou ingresso com vaga guardada enquanto o tempo corre: o aviso de falha lembra disso. */
  holdKept?: boolean;
  onPending?: () => void;
  onSuccess?: (intentId?: string) => void;
  onError?: (message: string) => void;
}

const UNPAID = new Set(['requires_action', 'requires_payment_method']);

function PaymentForm({
  orderId,
  intentType = 'payment',
  returnKind = 'ticket_order',
  submitLabel,
  disabled = false,
  holdKept = false,
  onPending,
  onSuccess,
  onError,
}: Omit<StripePaymentElementProps, 'clientSecret'>) {
  const { t } = useTranslation();
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements || disabled || submitting) {
      return;
    }
    setSubmitting(true);
    const returnQuery =
      returnKind === 'plan' || returnKind === 'debt'
        ? `kind=${returnKind}`
        : returnKind === 'booking'
          ? `bookingId=${encodeURIComponent(orderId)}`
          : `orderId=${encodeURIComponent(orderId)}`;
    const confirmParams = {
      return_url: `${window.location.origin}/checkout/result?${returnQuery}`,
    };
    try {
      if (intentType === 'setup') {
        const result = await stripe.confirmSetup({
          elements,
          confirmParams,
          redirect: 'if_required',
        });
        if (result.error) {
          onError?.(result.error.message || t('payment.element.paymentFailed'));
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
        onError?.(result.error.message || t('payment.element.paymentFailed'));
        return;
      }
      // QR do Pix fechado sem pagar: a vaga continua guardada e o formulário fica para tentar de novo.
      if (holdKept && UNPAID.has(result.paymentIntent?.status ?? '')) return;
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

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 rounded-card bg-surface border border-line">
        <PaymentElement />
      </div>
      <button
        type="submit"
        disabled={!stripe || !elements || disabled || submitting}
        className={cn(BUTTON_PRIMARY, 'w-full min-h-12 flex justify-center items-center gap-2')}
      >
        {submitting ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            <span>{t('payment.element.processing')}</span>
          </>
        ) : (
          <>
            <Lock size={15} />
            <span>{label}</span>
          </>
        )}
      </button>
    </form>
  );
}

function LoadedPaymentElement({
  clientSecret,
  holdKept,
  ...formProps
}: Omit<StripePaymentElementProps, 'holdKept'> & { holdKept: boolean }) {
  const { t, i18n } = useTranslation();
  const theme = useResolvedTheme();
  const { load, retry } = useStripeLoad();

  if (load.status === 'failed') return <PaymentLoadFailed holdKept={holdKept} onRetry={retry} />;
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
    // O Stripe não lê as variáveis CSS do app: as cores repetem os tokens `--ug-*` de cada tema.
    appearance:
      theme === 'light'
        ? {
            theme: 'stripe',
            variables: {
              colorPrimary: '#0f766e',
              colorBackground: '#faf6ee',
              colorText: '#231d16',
              colorDanger: '#9f1239',
              borderRadius: '12px',
            },
          }
        : {
            theme: 'night',
            variables: {
              colorPrimary: '#11d450',
              colorBackground: '#090d16',
              colorText: '#f8fafc',
              colorDanger: '#f87171',
              borderRadius: '12px',
            },
          },
  };

  return (
    <Elements key={clientSecret} stripe={load.stripe} options={options}>
      <PaymentForm {...formProps} holdKept={holdKept} />
    </Elements>
  );
}

export function StripePaymentElement({ holdKept = false, ...props }: StripePaymentElementProps) {
  const { t } = useTranslation();
  if (!isStripeConfigured) {
    return (
      <div className="p-4 rounded-card bg-warn-soft border border-warn-line text-meta text-warn">
        {t('payment.element.unavailable')}
      </div>
    );
  }
  return <LoadedPaymentElement holdKept={holdKept} {...props} />;
}
