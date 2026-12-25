import { expireAllOverdueOrdersUseCase } from '../../../domain/ticketing';
import { notifyPurchaseExpired } from '../purchases/notifyPurchaseExpired';

/** Pedido não pago no prazo (ex.: Pix vencido) libera os ingressos e avisa o comprador (D25, D52). */
export async function expireUnpaidTicketOrdersApplicationUseCase(): Promise<{
  expiredCount: number;
}> {
  const { expired } = await expireAllOverdueOrdersUseCase();
  for (const order of expired) {
    await notifyPurchaseExpired({
      ...order,
      type: 'ticket_order',
      title: order.eventSnapshot?.title || '',
    });
  }
  return { expiredCount: expired.length };
}
