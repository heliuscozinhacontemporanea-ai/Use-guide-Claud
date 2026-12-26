import type { PaymentOutcome } from '../../../../shared/hooks/usePaymentOutcome';
import type { PurchaseOutcomeActions } from '../../../../ui/components/purchases/PurchaseOutcomeCard';
import type { RenderPurchasePayment } from '../../../../ui/components/purchases/PurchaseOutcomeView';
import { PurchasePaymentDialog } from '../../../../ui/components/purchases/PurchasePaymentDialog';
import { TicketPaymentOutcome } from './TicketPaymentOutcome';

/** Página "Pagar" de um pedido de ingresso: na compra e em Compras. */
export function TicketPaymentDialog({
  orderId,
  onClose,
  onFinal,
  actions,
  renderPayment,
}: {
  /** `null` fecha a página. */
  orderId: string | null;
  onClose: () => void;
  onFinal?: (outcome: PaymentOutcome) => void;
  actions: PurchaseOutcomeActions;
  renderPayment: RenderPurchasePayment;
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
            renderPayment={renderPayment}
          />
        )
      }
    </PurchasePaymentDialog>
  );
}
