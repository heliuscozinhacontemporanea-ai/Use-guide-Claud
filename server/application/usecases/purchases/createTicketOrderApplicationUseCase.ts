import { createTicketOrderUseCase } from '../../../domain/ticketing';
import { queuePurchaseConfirmedEmail } from '../emails/queuePurchaseEmail';
import { countPurchaseStep } from './countPurchaseStep';

/** Cria o pedido. O gratuito já nasce pago, sem webhook: o comprovante sai daqui (D56). */
export async function createTicketOrderApplicationUseCase(
  ...args: Parameters<typeof createTicketOrderUseCase>
): ReturnType<typeof createTicketOrderUseCase> {
  const result = await createTicketOrderUseCase(...args);
  const { order } = result;
  const counted = { type: 'ticket_order', id: order.id, listingId: order.eventListingId } as const;
  await countPurchaseStep(counted, 'purchase_reserved');
  if (order.status === 'paid' && order.totalMinor === 0) {
    // Sem nada a pagar não há etapa de pagamento: contar as duas evita parecer que a pessoa desistiu nela.
    await countPurchaseStep(counted, 'purchase_payment_opened');
    await countPurchaseStep(counted, 'purchase_paid');
    // O pedido já está gravado: uma falha na fila não pode dizer à pessoa que a compra não saiu.
    await queuePurchaseConfirmedEmail({ type: 'ticket_order', id: order.id }, order.buyerId).catch(
      (error: unknown) =>
        console.error({ domain: 'notifications', operation: 'email.enqueue' }, 'fora da fila', {
          orderId: order.id,
          name: error instanceof Error ? error.name : 'UnknownError',
        })
    );
  }
  return result;
}
