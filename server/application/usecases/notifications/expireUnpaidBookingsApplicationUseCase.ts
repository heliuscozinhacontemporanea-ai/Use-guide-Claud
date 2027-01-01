import { expireOverdueBookingsUseCase } from '../../../domain/bookings';
import { notifyPurchaseExpired } from '../purchases/notifyPurchaseExpired';

/** Reserva não paga no prazo libera a vaga e avisa o comprador que chegou ao pagamento (D25, D52). */
export async function expireUnpaidBookingsApplicationUseCase(limit = 200): Promise<number> {
  const expired = await expireOverdueBookingsUseCase(limit);
  for (const booking of expired) {
    await notifyPurchaseExpired({
      ...booking,
      type: 'booking',
      title: booking.offerSnapshot.title,
    });
  }
  return expired.length;
}
