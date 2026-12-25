import type { TicketingPort } from '../../ports/ticketingPort';
import { loadCheckoutPromo } from './orderPromo';
import type { loadOccurrenceOnSale } from './orderSaleGuards';
import { loadTicketFeeConfig } from './ticketFeeConfig';
import { type OrderItemRequest, prepareOrderItems } from './prepareOrderItems';

/** Preço do pedido (lotes, cupom e taxas): o mesmo cálculo para conferir o cupom e para comprar. */
export async function priceTicketOrder(
  port: TicketingPort,
  params: {
    onSale: Awaited<ReturnType<typeof loadOccurrenceOnSale>>;
    items: OrderItemRequest[];
    promoCode: string | undefined;
    buyer: { uid: string; name: string };
    nowMs: number;
  }
) {
  const { occurrence, listing } = params.onSale;
  const types = await port.listTicketTypesByOccurrenceId(occurrence.id);
  const promo = await loadCheckoutPromo(params.promoCode, listing.id, params.buyer.uid);
  const priced = prepareOrderItems({
    items: params.items,
    typeMap: new Map(types.map((type) => [type.id, type])),
    occurrenceCapacity: occurrence.capacity,
    totalCommitted: types.reduce((sum, type) => sum + type.soldCount + type.reservedCount, 0),
    nowMs: params.nowMs,
    promo,
    buyer: { name: params.buyer.name },
    feeConfig: loadTicketFeeConfig(),
    serviceFeeMode: listing.salesPolicy.serviceFeeMode,
  });
  return { ...priced, promo: promo?.promo ?? null };
}
