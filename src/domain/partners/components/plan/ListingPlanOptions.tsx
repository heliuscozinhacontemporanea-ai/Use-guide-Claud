import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { RadioCardGroup, type RadioCardOption } from '../../../../ui/components/RadioCardGroup';
import type { SubscriptionPlan } from '../../types/partner';

export type ListingPlanChoice = SubscriptionPlan['id'];

interface ListingPlanOptionsProps {
  plans: SubscriptionPlan[];
  trialAvailable: boolean;
  selected: ListingPlanChoice | null;
  onSelect: (choice: ListingPlanChoice) => void;
}

/** Períodos do plano; o preço vem do catálogo do admin, e o backend recalcula ao cobrar (§8.5). */
export function ListingPlanOptions({
  plans,
  trialAvailable,
  selected,
  onSelect,
}: ListingPlanOptionsProps) {
  const { t, i18n } = useTranslation();
  const paidPlans = plans.filter((plan) => plan.id !== 'trial' && plan.isActive !== false);

  const options: RadioCardOption<ListingPlanChoice>[] = paidPlans.map((plan) => ({
    value: plan.id,
    title: plan.name,
    description: plan.description,
    aside: formatMoneyMinor(plan.priceMinor, i18n.language),
    asideHint: plan.monthlyEquivalentMinor
      ? t('listingPlan.options.perMonth', {
          amount: formatMoneyMinor(plan.monthlyEquivalentMinor, i18n.language),
        })
      : undefined,
  }));
  if (trialAvailable) {
    options.unshift({
      value: 'trial',
      title: t('listingPlan.options.trialName'),
      description: t('listingPlan.options.trialHint'),
      aside: t('listingPlan.options.free'),
    });
  }

  return (
    <>
      <RadioCardGroup
        name="listing-plan"
        legend={t('listingPlan.options.title')}
        options={options}
        value={selected ?? undefined}
        onChange={onSelect}
      />
      {paidPlans.length === 0 && (
        <p className="text-meta text-ink-muted">{t('listingPlan.options.empty')}</p>
      )}
    </>
  );
}
