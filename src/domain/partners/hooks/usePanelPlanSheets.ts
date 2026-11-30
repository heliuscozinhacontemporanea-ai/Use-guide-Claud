import { useState } from 'react';
import type { VerificationListingOption } from '../components/verification/verificationListingOption';
import { usePlanCheckout } from './usePlanCheckout';

/**
 * Folhas de verificação e de plano do painel, com o pagamento dentro do plano (D38). As versões
 * fazem os selos e o próprio plano relerem o estado depois de um envio ou de uma compra.
 */
export function usePanelPlanSheets(onPlanPurchased?: () => void) {
  const [verifying, setVerifying] = useState<VerificationListingOption | null>(null);
  const [verificationVersion, setVerificationVersion] = useState(0);
  const [planListing, setPlanListing] = useState<{ id: string; name: string } | null>(null);
  const checkout = usePlanCheckout(onPlanPurchased);
  return {
    verifying,
    setVerifying,
    verificationVersion,
    bumpVerification: () => setVerificationVersion((version) => version + 1),
    planListing,
    setPlanListing,
    checkout,
    planVersion: checkout.planVersion,
  };
}

export type PanelPlanSheets = ReturnType<typeof usePanelPlanSheets>;
