import type { BookingSummary, PublicFleetDay, PublicSlot } from '../types/bookings';
import type { FleetSelection } from './fleetSelection';

/** Escolha de um horário com vagas, guardada enquanto a pessoa entra ou para continuar a compra (D56). */
export interface KeptBooking {
  slot: PublicSlot | null;
  quantities: Record<string, number>;
}

/** Escolha de um aluguel ou translado por veículo. */
export interface KeptFleet {
  date: string;
  selection: FleetSelection;
  vehicles: number;
}

/** Onde a escolha fica guardada: uma por oferta. */
export function bookingChoiceScope(offerId: string): string {
  return `booking-${offerId}`;
}

/** Período, saída ou horário que a reserva por veículo ocupava no dia. */
export function fleetSelectionOf(
  booking: Pick<BookingSummary, 'kind' | 'lines' | 'offer'>,
  day: PublicFleetDay
): FleetSelection {
  const optionId = booking.lines[0]?.priceOptionId;
  const period = day.fixed.find(
    (entry) =>
      Date.parse(entry.startsAt) === Date.parse(booking.offer.startsAt) &&
      // No aluguel, a opção de preço é o próprio período; no translado, o preço é um só.
      (booking.kind === 'transfer' || entry.id === optionId)
  );
  if (period) return { mode: 'fixed', periodId: period.id };
  return {
    mode: 'custom',
    startsAt: booking.offer.startsAt,
    ...(booking.offer.durationMinutes ? { hours: booking.offer.durationMinutes / 60 } : {}),
  };
}
