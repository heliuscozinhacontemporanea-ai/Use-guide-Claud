import { TicketingDomainError, type TicketOrder } from '../../../domain/ticketing';

/** Pedido que ainda pode ser pago: nem cancelado, nem com o tempo da reserva encerrado. */
export function assertTicketOrderPayable(order: TicketOrder): void {
  if (order.status === 'canceled') {
    throw new TicketingDomainError('ORDER_CANCELED', 'Este pedido foi cancelado.');
  }
  const reservationEnded = !!order.expiresAt && new Date(order.expiresAt).getTime() <= Date.now();
  if (order.status === 'expired' || reservationEnded) {
    throw new TicketingDomainError(
      'ORDER_EXPIRED',
      'O tempo para pagar terminou. Escolha os ingressos de novo.'
    );
  }
}
