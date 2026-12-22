import type { PublicTicketTypeProjection } from '../types/ticketing';

type Quantities = Record<string, number>;

/** Escolha limitada ao que ainda está à venda: o estoque pode mudar enquanto a pessoa decide. */
export function availableQuantities(
  quantities: Quantities,
  ticketTypes: PublicTicketTypeProjection[]
): Quantities {
  return Object.fromEntries(
    ticketTypes.map((ticketType) => {
      const chosen = quantities[ticketType.id] || 0;
      const allowed =
        ticketType.status === 'on_sale' ? Math.min(chosen, ticketType.availableQuantity) : 0;
      return [ticketType.id, allowed < ticketType.minPerOrder ? 0 : allowed];
    })
  );
}

/** Quantidade depois de um toque em + ou −, dentro do mínimo, do máximo e do limite por pessoa. */
export function changedQuantities(
  quantities: Quantities,
  ticketType: PublicTicketTypeProjection,
  delta: number,
  maxPerUser: number
): Quantities {
  const next = Math.max(0, (quantities[ticketType.id] || 0) + delta);
  const otherTotal = Object.entries(quantities).reduce(
    (sum, [id, quantity]) => (id === ticketType.id ? sum : sum + quantity),
    0
  );
  const maxAllowed = Math.min(
    ticketType.maxPerOrder,
    ticketType.availableQuantity,
    Math.max(0, maxPerUser - otherTotal)
  );
  if (next > 0 && next < ticketType.minPerOrder) {
    const target = delta > 0 && ticketType.minPerOrder <= maxAllowed ? ticketType.minPerOrder : 0;
    return { ...quantities, [ticketType.id]: target };
  }
  return next > maxAllowed ? quantities : { ...quantities, [ticketType.id]: next };
}
