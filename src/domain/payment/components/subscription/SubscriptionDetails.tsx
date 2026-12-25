import { useTranslation } from 'react-i18next';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import type { PlanPeriodOption, PlanSubscription } from '../../types/payment';
import { formatBillingDate, formatPlanAmount } from '../../utils/formatPlanAmount';
import { LIVE_SUBSCRIPTION_STATUSES } from './subscriptionStatus';

function useStatusMessage(subscription: PlanSubscription): string {
  const { t, i18n } = useTranslation();
  const date = subscription.currentPeriodEnd
    ? formatBillingDate(subscription.currentPeriodEnd, i18n.language)
    : '';
  if (subscription.status === 'past_due' || subscription.status === 'unpaid') {
    return t('payment.subscription.statusPastDue');
  }
  if (subscription.status === 'canceled' || subscription.status === 'incomplete_expired') {
    return t('payment.subscription.statusCanceled');
  }
  if (subscription.status === 'incomplete' || subscription.status === 'paused') {
    return t('payment.subscription.statusIncomplete');
  }
  if (subscription.cancelAtPeriodEnd) {
    return t('payment.subscription.statusCancelScheduled', { date });
  }
  return subscription.status === 'trialing'
    ? t('payment.subscription.statusTrialing', { date })
    : t('payment.subscription.statusActive', { date });
}

interface SubscriptionDetailsProps {
  subscription: PlanSubscription;
  plans: PlanPeriodOption[];
  acting: boolean;
  onManage: () => void;
  onToggleRenewal: () => void;
  onChangePeriod: () => void;
  onKeepCurrent: () => void;
}

export function SubscriptionDetails({
  subscription,
  plans,
  acting,
  onManage,
  onToggleRenewal,
  onChangePeriod,
  onKeepCurrent,
}: SubscriptionDetailsProps) {
  const { t, i18n } = useTranslation();
  const message = useStatusMessage(subscription);
  const isLive = LIVE_SUBSCRIPTION_STATUSES.has(subscription.status);
  const pending = plans.find((plan) => plan.id === subscription.pendingPlanId);

  return (
    <>
      <p
        className={
          subscription.status === 'past_due' ? 'text-body text-warn' : 'text-body text-ink-muted'
        }
      >
        {message}
      </p>
      {pending && subscription.pendingChangeAt && (
        <div className="flex flex-wrap items-center gap-3 p-3 rounded-control bg-info-soft border border-info-line">
          <p className="text-meta text-info flex-1 min-w-[min(12rem,100%)] break-words">
            {t('payment.subscription.pendingChange', {
              date: formatBillingDate(subscription.pendingChangeAt, i18n.language),
              plan: pending.name,
              amount: formatPlanAmount(pending.priceMinor, i18n.language),
            })}
          </p>
          <button
            type="button"
            onClick={onKeepCurrent}
            disabled={acting}
            className={BUTTON_SECONDARY}
          >
            {t('payment.subscription.keepCurrent')}
          </button>
        </div>
      )}
      {isLive && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onManage} disabled={acting} className={BUTTON_PRIMARY}>
            {t('payment.subscription.manageCard')}
          </button>
          {plans.length > 1 && subscription.status !== 'past_due' && (
            <button
              type="button"
              onClick={onChangePeriod}
              disabled={acting}
              className={BUTTON_SECONDARY}
            >
              {t('payment.subscription.changePeriod')}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleRenewal}
            disabled={acting}
            className={BUTTON_SECONDARY}
          >
            {subscription.cancelAtPeriodEnd
              ? t('payment.subscription.resumeRenewal')
              : t('payment.subscription.cancelRenewal')}
          </button>
        </div>
      )}
    </>
  );
}
