import { useState } from 'react';
import type { PublicTicketTypeProjection } from '../types/ticketing';
import { availableQuantities, changedQuantities } from '../utils/ticketQuantities';

/** Quantos ingressos de cada lote e quanto dá, com a taxa de serviço já no preço (D56). */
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
  const sum = (of: (ticketType: PublicTicketTypeProjection) => number) =>
    selectedItems.reduce((total, entry) => total + of(entry.ticketType) * entry.quantity, 0);
  const subtotalMinor = sum((ticketType) => ticketType.priceMinor);
  const maxPerUser = Math.min(Math.max(maxTicketsPerUser || 5, 1), 100);

  return {
    quantities,
    selectedItems,
    totalQuantity: sum(() => 1),
    subtotalMinor,
    serviceFeeMinor: sum((ticketType) => ticketType.serviceFeeMinor),
    isAllFree: selectedItems.length > 0 && subtotalMinor === 0,
    maxPerUser,
    changeQuantity: (ticketType: PublicTicketTypeProjection, delta: number) =>
      setChosen((previous) =>
        changedQuantities(availableQuantities(previous, ticketTypes), ticketType, delta, maxPerUser)
      ),
    clear: () => setChosen({}),
  };
}

export type TicketSelection = ReturnType<typeof useTicketSelection>;
