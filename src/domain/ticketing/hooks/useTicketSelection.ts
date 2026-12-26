import { useState } from 'react';
import type { PublicTicketTypeProjection } from '../types/ticketing';
import { availableQuantities, changedQuantities } from '../utils/ticketQuantities';

/** Quantos ingressos de cada lote e o preço deles, sem as taxas (D56). */
export function useTicketSelection(
  ticketTypes: PublicTicketTypeProjection[],
  maxTicketsPerUser: number,
  initial: Record<string, number> = {}
) {
  const [chosen, setChosen] = useState(initial);
  const quantities = availableQuantities(chosen, ticketTypes);
  const selectedItems = ticketTypes
    .map((ticketType) => ({ ticketType, quantity: quantities[ticketType.id] || 0 }))
    .filter((entry) => entry.quantity > 0);
  const units = selectedItems.map(({ ticketType, quantity }) => ({
    priceMinor: ticketType.priceMinor,
    quantity,
  }));
  const maxPerUser = Math.min(Math.max(maxTicketsPerUser || 5, 1), 100);

  return {
    quantities,
    selectedItems,
    units,
    totalQuantity: units.reduce((total, { quantity }) => total + quantity, 0),
    isAllFree: units.length > 0 && units.every(({ priceMinor }) => priceMinor <= 0),
    maxPerUser,
    changeQuantity: (ticketType: PublicTicketTypeProjection, delta: number) =>
      setChosen((previous) =>
        changedQuantities(availableQuantities(previous, ticketTypes), ticketType, delta, maxPerUser)
      ),
    clear: () => setChosen({}),
  };
}

export type TicketSelection = ReturnType<typeof useTicketSelection>;
