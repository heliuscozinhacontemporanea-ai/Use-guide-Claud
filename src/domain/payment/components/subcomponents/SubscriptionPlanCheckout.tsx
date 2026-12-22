import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StripePaymentElement } from '../../adapters/ui/StripePaymentElement';
import { usePlanSubscriptionCheckout } from '../../hooks/usePlanSubscriptionCheckout';
import type { PaidPlanId } from '../../types/payment';
import { formatPlanAmount } from '../../utils/formatPlanAmount';
import { CheckoutError, CheckoutLoading, CheckoutPending } from './CheckoutStatusNotice';
import { PlanActiveNotice } from './PlanActiveNotice';

interface SubscriptionPlanCheckoutProps {
  itemId: string;
  planId: PaidPlanId;
  itemName: string;
  amountMinor: number;
  onClose: () => void;
  onActivated?: (subscriptionId: string) => void;
}

export function SubscriptionPlanCheckout({
  itemId,
  planId,
  itemName,
  amountMinor,
  onClose,
  onActivated,
}: SubscriptionPlanCheckoutProps) {
  const { t, i18n } = useTranslation();
  const { status, error, checkout, start, waitForActivation, fail, reset } =
    usePlanSubscriptionCheckout(itemId, planId);

  useEffect(() => {
    if (status === 'idle') {
      void start();
    }
  }, [status, start]);

  useEffect(() => {
    if (status === 'active' && checkout) {
      onActivated?.(checkout.subscriptionId);
    }
  }, [status, checkout, onActivated]);

  useEffect(() => {
    if (status === 'activating' && checkout && !checkout.clientSecret) {
      waitForActivation();
    }
  }, [status, checkout, waitForActivation]);

  if (status === 'active') {
    return (
      <PlanActiveNotice
        title={t('payment.checkout.successTitle')}
        description={t('payment.checkout.successDescription', { plan: itemName })}
        onClose={onClose}
      />
    );
  }

  return (
    <div className="space-y-4">
      {error && <CheckoutError message={error} onRetry={status === 'failed' ? reset : undefined} />}
      {status === 'starting' && <CheckoutLoading />}
      {status === 'activating' && (
        <CheckoutPending
          title={t('payment.checkout.activatingTitle')}
          description={t('payment.checkout.activatingDescription')}
        />
      )}
      {status === 'delayed' && (
        <CheckoutPending
          title={t('payment.checkout.processingTitle')}
          description={t('payment.checkout.activationDelayed')}
        />
      )}
      {status === 'ready' && checkout?.clientSecret && (
        <>
          {checkout.intentType === 'setup' && (
            <p className="text-meta text-ink-muted">{t('payment.checkout.trialNotice')}</p>
          )}
          <StripePaymentElement
            returnKind="plan"
            clientSecret={checkout.clientSecret}
            orderId={checkout.subscriptionId}
            intentType={checkout.intentType === 'setup' ? 'setup' : 'payment'}
            submitLabel={t('payment.checkout.subscribeButton', {
              amount: formatPlanAmount(amountMinor, i18n.language),
              period: t(`payment.period.${planId}`),
            })}
            onError={fail}
            onSuccess={waitForActivation}
          />
        </>
      )}
    </div>
  );
}
