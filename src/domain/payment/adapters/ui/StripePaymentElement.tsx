import {
  Elements,
  ExpressCheckoutElement,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import type {
  StripeElementsOptions,
  StripeError,
  StripePaymentElementOptions,
} from '@stripe/stripe-js';
import { Loader2, Lock } from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResolvedTheme } from '../../../../shared/context/ThemeContext';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../../shared/i18n';
import { cn } from '../../../../shared/utils/cn';
import { StickyBar } from '../../../../ui/components/StickyBar';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { isStripeConfigured } from '../stripeLoader';
import { PaymentLoadFailed } from './PaymentLoadFailed';
import { STRIPE_APPEARANCE } from './stripeAppearance';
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
  /**
   * Compra de ingresso ou reserva (D56): Apple Pay e Google Pay em cima, e o botão de pagar fixo no pé
   * da página com esta linha por cima.
   */
  payNote?: ReactNode;
  /** O Pix pede um e-mail: o da conta já entra no campo, e a pessoa pode trocar. */
  payerEmail?: string;
  onPending?: () => void;
  onSuccess?: (intentId?: string) => void;
  onError?: (message: string) => void;
}

const UNPAID = new Set(['requires_action', 'requires_payment_method']);

/** Pix primeiro para quem lê em português; quem vem de fora paga quase sempre com cartão. */
const methodOrder = (language: string) =>
  language === 'pt-BR' ? ['pix', 'card'] : ['card', 'pix'];

/** Só a recusa do cartão e o campo errado têm texto para quem paga; o resto é mensagem técnica em inglês. */
const reasonToShow = ({ type, message }: StripeError): string | undefined =>
  type === 'card_error' || type === 'validation_error' ? message : undefined;

function paymentOptions(
  language: string,
  walletsOnTop: boolean,
  payerEmail: string | undefined
): StripePaymentElementOptions {
  return {
    layout: { type: 'accordion', radios: 'always', spacedAccordionItems: false },
    paymentMethodOrder: methodOrder(language),
    ...(payerEmail ? { defaultValues: { billingDetails: { email: payerEmail } } } : {}),
    // Já estão em cima, no botão próprio.
    ...(walletsOnTop ? { wallets: { applePay: 'never', googlePay: 'never' } } : {}),
  };
}

/** Só as carteiras que não pedem dados: Apple Pay e Google Pay, quando o aparelho tem. */
function WalletButtons({ onConfirm }: { onConfirm: () => void }) {
  const { t } = useTranslation();
  const [available, setAvailable] = useState(false);
  return (
    <div className={available ? 'space-y-3' : 'h-0 overflow-hidden'}>
      <ExpressCheckoutElement
        options={{
          buttonHeight: 48,
          buttonType: { applePay: 'plain', googlePay: 'plain' },
          paymentMethods: {
            applePay: 'auto',
            googlePay: 'auto',
            link: 'never',
            amazonPay: 'never',
            paypal: 'never',
            klarna: 'never',
          },
        }}
        onReady={({ availablePaymentMethods }) => setAvailable(Boolean(availablePaymentMethods))}
        onConfirm={onConfirm}
      />
      {available && (
        <p className="flex items-center gap-3 text-meta text-ink-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
          {t('checkout.or')}
        </p>
      )}
    </div>
  );
}

function PaymentForm({
  orderId,
  intentType = 'payment',
  returnKind = 'ticket_order',
  submitLabel,
  disabled = false,
  holdKept = false,
  payNote,
  payerEmail,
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
          onError?.(reasonToShow(result.error) ?? t('payment.element.paymentFailed'));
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
        onError?.(reasonToShow(result.error) ?? t('payment.element.paymentFailed'));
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

  const isPurchase = payNote !== undefined;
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
      className={isPurchase ? 'flex flex-1 flex-col gap-4' : 'space-y-4'}
    >
      {isPurchase && <WalletButtons onConfirm={() => void confirm()} />}
      {/* Na compra, a lista do Stripe já é o cartão da página. */}
      <div className={isPurchase ? undefined : 'p-4 rounded-card bg-surface border border-line'}>
        <PaymentElement options={paymentOptions(i18n.language, isPurchase, payerEmail)} />
      </div>
      {isPurchase ? (
        <StickyBar className="space-y-2">
          {payNote}
          {button}
        </StickyBar>
      ) : (
        button
      )}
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
    appearance: STRIPE_APPEARANCE[theme === 'light' ? 'light' : 'dark'],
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
