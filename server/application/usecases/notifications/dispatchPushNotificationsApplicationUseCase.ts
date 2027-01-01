import { getBookingUseCase } from '../../../domain/bookings';
import { dispatchPushNotificationsUseCase, type StillTrue } from '../../../domain/notifications';
import { retrievePaymentIntentUseCase } from '../../../domain/payment';
import { getTicketOrderUseCase } from '../../../domain/ticketing';

const SYSTEM_ACTOR = { uid: 'system:push', admin: true };

async function waitingPayment(reference: string) {
  const [type, id = ''] = reference.split(':');
  if (type === 'booking') {
    const booking = await getBookingUseCase(id);
    return booking?.status === 'pending_payment' ? booking : null;
  }
  const { order } = await getTicketOrderUseCase(SYSTEM_ACTOR, id);
  return order.status === 'pending_payment' || order.status === 'payment_failed' ? order : null;
}

/**
 * O lembrete da compra só sai se ela ainda espera o pagamento. Sem resposta do Stripe ele não sai: a pessoa pode
 * já ter pago, e pedir de novo faria pagar duas vezes.
 */
const stillTrueAt =
  (now: Date): StillTrue =>
  async ({ type, link }) => {
    if (type !== 'purchase_waiting_tickets' && type !== 'purchase_waiting_booking') return true;
    const purchase = await waitingPayment(link?.id ?? '');
    if (!purchase?.paymentIntentId || !purchase.expiresAt) return false;
    if (new Date(purchase.expiresAt).getTime() <= now.getTime()) return false;
    const live = await retrievePaymentIntentUseCase(purchase.paymentIntentId).catch(() => null);
    return live !== null && live.status !== 'processing' && live.status !== 'succeeded';
  };

/** Envia os avisos do celular que estão na fila. */
export function dispatchPushNotificationsApplicationUseCase(now = new Date()) {
  return dispatchPushNotificationsUseCase(now, stillTrueAt(now));
}
