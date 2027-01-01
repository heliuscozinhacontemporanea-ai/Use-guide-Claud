import { type PurchaseStep, recordPurchaseStepUseCase } from '../../../domain/insights';

export interface CountedPurchase {
  type: 'ticket_order' | 'booking';
  id: string;
  /** Evento ou anúncio da compra. */
  listingId: string;
}

/** Conta a etapa para medir em que ponto as pessoas desistem (D56). A falha nunca atrapalha a compra. */
export async function countPurchaseStep(purchase: CountedPurchase, step: PurchaseStep) {
  await recordPurchaseStepUseCase({
    itemId: purchase.listingId,
    itemCollection: purchase.type === 'ticket_order' ? 'events' : 'items',
    purchaseId: purchase.id,
    step,
  }).catch((error: unknown) =>
    console.error({ domain: 'insights', operation: 'recordPurchaseStep' }, 'não contada', {
      step,
      name: error instanceof Error ? error.name : 'UnknownError',
    })
  );
}
