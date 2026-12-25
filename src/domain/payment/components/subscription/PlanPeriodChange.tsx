import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RadioCardGroup } from '../../../../ui/components/RadioCardGroup';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import type { PaidPlanId, PlanPeriodOption, PlanSubscription } from '../../types/payment';
import { formatBillingDate, formatPlanAmount } from '../../utils/formatPlanAmount';

interface PlanPeriodChangeProps {
  subscription: PlanSubscription;
  plans: PlanPeriodOption[];
  acting: boolean;
  onConfirm: (planId: PaidPlanId) => void;
  onBack: () => void;
}

/** Troca de período na próxima renovação (D13): sem proração e sem pedir o cartão de novo. */
export function PlanPeriodChange({
  subscription,
  plans,
  acting,
  onConfirm,
  onBack,
}: PlanPeriodChangeProps) {
  const { t, i18n } = useTranslation();
  const [selected, setSelected] = useState<PaidPlanId>(
    subscription.pendingPlanId ?? subscription.planId
  );
  const date = subscription.currentPeriodEnd
    ? formatBillingDate(subscription.currentPeriodEnd, i18n.language)
    : '';
  const unchanged = selected === (subscription.pendingPlanId ?? subscription.planId);

  return (
    <div className="space-y-3">
      <RadioCardGroup
        name="plan-period"
        legend={t('payment.subscription.changeTitle')}
        hint={t('payment.subscription.changeHint', { date })}
        options={plans.map((plan) => ({
          value: plan.id,
          title: plan.name,
          description:
            plan.id === subscription.planId ? t('payment.subscription.currentPeriod') : undefined,
          aside: formatPlanAmount(plan.priceMinor, i18n.language),
        }))}
        value={selected}
        onChange={setSelected}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onConfirm(selected)}
          disabled={acting || unchanged}
          className={BUTTON_PRIMARY}
        >
          {t('payment.subscription.changeConfirm', { date })}
        </button>
        <button type="button" onClick={onBack} disabled={acting} className={BUTTON_SECONDARY}>
          {t('payment.subscription.changeBack')}
        </button>
      </div>
    </div>
  );
}
