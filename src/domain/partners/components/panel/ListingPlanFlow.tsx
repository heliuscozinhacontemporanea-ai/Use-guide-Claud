import type React from 'react';
import type { SubscriptionPlan } from '../../types/partner';
import type { PartnerContentRecord } from '../../types/partnerContent';
import { ListingPlanDialog, type PaidPlanSelection } from '../plan/ListingPlanDialog';
import { ListingVerificationDialog } from '../verification/ListingVerificationDialog';
import type { VerificationListingOption } from '../verification/verificationListingOption';

/** Folhas de verificação e de plano de um estabelecimento; o plano abre a verificação e o pagamento como páginas. */
export function ListingPlanFlow({
  items,
  plans,
  verifying,
  onVerifyingChange,
  planListing,
  onPlanListingChange,
  onClosedVerification,
  onClosedPlan,
  onSelectPaidPlan,
  renderSubscription,
  reloadKey,
  checkout,
}: {
  items: PartnerContentRecord[];
  plans: SubscriptionPlan[];
  verifying: VerificationListingOption | null;
  onVerifyingChange: (listing: VerificationListingOption | null) => void;
  planListing: { id: string; name: string } | null;
  onPlanListingChange: (listing: { id: string; name: string } | null) => void;
  /** Para os selos relerem o estado depois de um envio, um trial ou uma compra. */
  onClosedVerification: () => void;
  onClosedPlan: () => void;
  onSelectPaidPlan: (selection: PaidPlanSelection) => void;
  renderSubscription?: (itemId: string, onLiveChange: (live: boolean) => void) => React.ReactNode;
  reloadKey?: string;
  /** Pagamento do plano (domínio payment, pela composição): página da folha do plano. */
  checkout?: React.ReactNode;
}) {
  const summary = (item: PartnerContentRecord) => ({
    id: item.id,
    name: item.name,
    category: item.category,
  });
  const closeVerification = () => {
    onVerifyingChange(null);
    onClosedVerification();
  };
  const verification = verifying && (
    <ListingVerificationDialog
      listing={verifying}
      accountListings={items.map(summary)}
      onClose={closeVerification}
    />
  );
  // Aberta a partir do plano, a verificação (e o pagamento) entra como página da folha do plano (D38).
  if (!planListing) return verification || null;
  return (
    <ListingPlanDialog
      listing={planListing}
      plans={plans}
      reloadKey={reloadKey}
      onClose={() => {
        if (verifying) closeVerification();
        onPlanListingChange(null);
        onClosedPlan();
      }}
      onVerify={() => {
        const listing = items.find((item) => item.id === planListing.id);
        if (listing) onVerifyingChange(summary(listing));
      }}
      onSelectPaidPlan={onSelectPaidPlan}
      renderSubscription={renderSubscription}
    >
      {verification}
      {checkout}
    </ListingPlanDialog>
  );
}
