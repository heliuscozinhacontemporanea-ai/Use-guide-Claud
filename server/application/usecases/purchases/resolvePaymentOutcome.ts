import { getPaymentReferenceUseCase, retrievePaymentIntentUseCase } from '../../../domain/payment';

/**
 * O que a tela do resultado mostra (D52). `closed`: a compra já seguiu outro caminho (reembolsada,
 * cancelada), e a tela leva para Compras.
 */
export type PaymentOutcome =
  'confirming' | 'confirmed' | 'declined' | 'expired' | 'late_refund' | 'closed';

export interface PurchasePaymentState {
  phase: 'open' | 'paid' | 'expired' | 'closed';
  expiresAt: string | null;
  paymentIntentId?: string;
}

const REFUND_STATUSES = new Set(['refund_requested', 'refunded']);

/**
 * O webhook é a fonte da verdade; o pagamento só é consultado no Stripe para não dizer "recusado" ou
 * "nada foi cobrado" enquanto outra tentativa está em andamento.
 */
export async function resolvePaymentOutcome(
  purchase: PurchasePaymentState,
  now = new Date()
): Promise<PaymentOutcome> {
  if (purchase.phase === 'paid') return 'confirmed';
  if (purchase.phase === 'closed') return 'closed';
  const timeIsUp =
    purchase.phase === 'expired' ||
    (purchase.expiresAt !== null && new Date(purchase.expiresAt).getTime() <= now.getTime());
  if (!purchase.paymentIntentId) return timeIsUp ? 'expired' : 'confirming';

  const recorded = (await getPaymentReferenceUseCase(purchase.paymentIntentId))?.status ?? '';
  if (REFUND_STATUSES.has(recorded)) return 'late_refund';
  if (recorded === 'succeeded') return 'confirming';
  if (!timeIsUp && recorded !== 'failed') return 'confirming';

  const live = await retrievePaymentIntentUseCase(purchase.paymentIntentId).catch(() => null);
  if (!live || live.status === 'succeeded' || live.status === 'processing') return 'confirming';
  if (timeIsUp) return 'expired';
  return live.declined ? 'declined' : 'confirming';
}
