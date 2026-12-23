import { RefreshCw, ShieldCheck } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUI } from '../../../../shared/stores/useUIStore';
import { Dialog } from '../../../../ui/components/Dialog';
import { Skeleton } from '../../../../ui/components/Skeleton';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { useListingPlan } from '../../hooks/useListingPlan';
import { useListingVerification } from '../../hooks/useListingVerification';
import type { PlanListingOption } from '../../types/listingPlan';
import type { SubscriptionPlan } from '../../types/partner';
import { formatPlanDate } from '../../utils/listingPlanStatus';
import { ListingPlanBenefits } from './ListingPlanBenefits';
import { type ListingPlanChoice, ListingPlanOptions } from './ListingPlanOptions';
import { ListingPlanStatus } from './ListingPlanStatus';

export interface PaidPlanSelection {
  itemId: string;
  planId: SubscriptionPlan['id'];
  itemName: string;
  amountMinor: number;
}

interface ListingPlanDialogProps {
  listing: PlanListingOption;
  plans: SubscriptionPlan[];
  onClose: () => void;
  onVerify: () => void;
  onSelectPaidPlan: (selection: PaidPlanSelection) => void;
  /**
   * Assinatura no cartão deste estabelecimento (domínio payment), montada pela composição. Com
   * assinatura viva, a troca de período fica nela (D13) e o diálogo esconde a compra nova.
   */
  renderSubscription?: (itemId: string, onLiveChange: (live: boolean) => void) => ReactNode;
  /** Muda depois de uma verificação enviada ou de uma compra: o plano e o selo são relidos. */
  reloadKey?: string;
  /** Verificação e pagamento abertos a partir do plano: entram como páginas desta folha (D38). */
  children?: ReactNode;
}

const WIDE = 'w-full min-h-12 inline-flex items-center justify-center gap-2';

export function ListingPlanDialog({
  listing,
  plans,
  onClose,
  onVerify,
  onSelectPaidPlan,
  renderSubscription,
  reloadKey,
  children,
}: ListingPlanDialogProps) {
  const { t, i18n } = useTranslation();
  const { showToast } = useUI();
  const plan = useListingPlan(listing.id);
  const verification = useListingVerification(listing.id);
  const [choice, setChoice] = useState<ListingPlanChoice | null>(null);
  const [subscriptionLive, setSubscriptionLive] = useState(false);
  const loading = plan.loading || verification.loading;
  const error = plan.error ?? verification.error;
  const verified = verification.data?.status === 'approved';
  const firstKey = useRef(reloadKey);
  const { reload: reloadPlan } = plan;
  const { reload: reloadVerification } = verification;
  useEffect(() => {
    if (reloadKey === firstKey.current) return;
    void reloadPlan();
    void reloadVerification();
  }, [reloadKey, reloadPlan, reloadVerification]);

  const proceed = async () => {
    if (choice === 'trial') {
      try {
        const view = await plan.activateTrial();
        showToast(
          t('listingPlan.trialActivated', {
            date: view.planUntil ? formatPlanDate(view.planUntil, i18n.language) : '',
          }),
          'success'
        );
      } catch (err: unknown) {
        showToast(
          err instanceof Error ? err.message : t('listingPlan.errors.INTERNAL_ERROR'),
          'error'
        );
      }
      return;
    }
    const selected = plans.find((option) => option.id === choice);
    if (!selected) return;
    onSelectPaidPlan({
      itemId: listing.id,
      planId: selected.id,
      itemName: t('listingPlan.checkoutName', { plan: selected.name, name: listing.name }),
      amountMinor: selected.priceMinor,
    });
  };

  return (
    <Dialog
      size="full"
      pages
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t('listingPlan.dialog.title')}
      description={listing.name}
    >
      <div className="space-y-5 pt-2">
        {loading ? (
          <PlanSkeleton label={t('listingPlan.dialog.loading')} />
        ) : error || !plan.data ? (
          <div className="space-y-3">
            <p className="text-body text-danger">{error}</p>
            <button
              type="button"
              onClick={() => {
                void plan.reload();
                void verification.reload();
              }}
              className={`${BUTTON_SECONDARY} inline-flex items-center gap-2`}
            >
              <RefreshCw size={16} aria-hidden="true" />
              {t('listingPlan.dialog.retry')}
            </button>
          </div>
        ) : (
          <>
            <ListingPlanStatus view={plan.data} />
            {renderSubscription?.(listing.id, setSubscriptionLive)}
            <ListingPlanBenefits />
            {subscriptionLive ? null : verified ? (
              <>
                <ListingPlanOptions
                  plans={plans}
                  trialAvailable={plan.data.trialAvailable}
                  selected={choice}
                  onSelect={setChoice}
                />
                <button
                  type="button"
                  onClick={() => void proceed()}
                  disabled={choice === null || plan.activating}
                  className={`${BUTTON_PRIMARY} ${WIDE}`}
                >
                  {plan.activating
                    ? t('listingPlan.actions.processing')
                    : choice === 'trial'
                      ? t('listingPlan.actions.activateTrial')
                      : t('listingPlan.actions.continue')}
                </button>
              </>
            ) : (
              <div className="space-y-3 p-4 rounded-control bg-warn-soft border border-warn-line">
                <p className="text-meta text-warn">{t('listingPlan.verificationRequired')}</p>
                <button type="button" onClick={onVerify} className={`${BUTTON_SECONDARY} ${WIDE}`}>
                  <ShieldCheck size={16} aria-hidden="true" />
                  {t('listingPlan.verifyAction')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {children}
    </Dialog>
  );
}

/** Carregando dentro da folha (D38), na forma do plano: situação, benefícios e opções. */
function PlanSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-4">
      <Skeleton className="h-20 rounded-card" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-28 rounded-card" />
      <Skeleton className="h-16 rounded-card" />
      <Skeleton className="h-16 rounded-card" />
      <Skeleton className="h-12 rounded-control" />
    </div>
  );
}
