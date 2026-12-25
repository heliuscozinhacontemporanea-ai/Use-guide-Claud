import type { PaymentOutcome } from '../../../../shared/hooks/usePaymentOutcome';
import type { PurchaseOutcomeActions } from '../../../../ui/components/purchases/PurchaseOutcomeCard';
import { PurchasePaymentDialog } from '../../../../ui/components/purchases/PurchasePaymentDialog';
import { TicketPaymentOutcome } from './TicketPaymentOutcome';

/** Página "Pagar" de um pedido de ingresso: na compra e em Compras. */
export function TicketPaymentDialog({
  orderId,
  onClose,
  onFinal,
  actions,
}: {
  /** `null` fecha a página. */
  orderId: string | null;
  onClose: () => void;
  onFinal?: (outcome: PaymentOutcome) => void;
  actions: PurchaseOutcomeActions;
}) {
  return (
    <PurchasePaymentDialog open={orderId !== null} onClose={onClose}>
      {(onPayingChange) =>
        orderId && (
          <TicketPaymentOutcome
            key={orderId}
            orderId={orderId}
            startPaying
            onPayingChange={onPayingChange}
            onFinal={onFinal}
            actions={actions}
          />
        )
      }
    </PurchasePaymentDialog>
  );
}
