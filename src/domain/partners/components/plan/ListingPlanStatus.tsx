import { useTranslation } from 'react-i18next';
import type { ListingPlanView } from '../../types/listingPlan';
import { formatPlanDate } from '../../utils/listingPlanStatus';

export function ListingPlanStatus({ view }: { view: ListingPlanView }) {
  const { t, i18n } = useTranslation();

  if (!view.planActive || !view.planType) {
    return <p className="text-body text-ink-muted">{t('listingPlan.status.none')}</p>;
  }

  const sealMessage = view.sealSuspended
    ? t('listingPlan.status.sealSuspended')
    : view.seal.isVerified
      ? t('listingPlan.status.sealOn')
      : t('listingPlan.status.sealPendingVerification');

  return (
    <div className="space-y-1.5 p-[16px] rounded-card bg-surface border border-line break-words hyphens-auto">
      <p className="text-body font-semibold text-ink">
        {view.planType === 'admin'
          ? t('listingPlan.status.adminGranted')
          : t('listingPlan.status.activeUntil', {
              plan: t(`listingPlan.planNames.${view.planType}`),
              date: view.planUntil ? formatPlanDate(view.planUntil, i18n.language) : '',
            })}
      </p>
      <p
        className={
          view.sealSuspended || !view.seal.isVerified
            ? 'text-meta text-warn'
            : 'text-meta text-ink-muted'
        }
      >
        {sealMessage}
      </p>
    </div>
  );
}
