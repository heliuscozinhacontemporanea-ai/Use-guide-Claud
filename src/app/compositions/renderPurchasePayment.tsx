import { PurchasePaymentForm } from '../../domain/payment';
import type { RenderPurchasePayment } from '../../ui/components/purchases/PurchaseOutcomeView';

/** Página de pagar de ingressos e reservas: quem vende não importa o domínio de pagamento. */
export const renderPurchasePayment: RenderPurchasePayment = (props) => (
  <PurchasePaymentForm {...props} />
);
