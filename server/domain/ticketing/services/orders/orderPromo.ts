import {
  getPromoCodeForCheckoutUseCase,
  releasePromoUseUseCase,
  reservePromoUseUseCase,
  restorePromoUseUseCase,
} from '../../../promotions';

/** Cupom informado na compra que vale para o evento; lança o motivo quando não vale (B1). */
export function loadCheckoutPromo(code: string | undefined, eventId: string, buyerUid: string) {
  if (!code) return Promise.resolve(null);
  return getPromoCodeForCheckoutUseCase({ code, target: { kind: 'event', id: eventId }, buyerUid });
}

/**
 * Guarda o uso do cupom antes de criar o pedido e o devolve se o pedido não for criado, ou se outro
 * toque simultâneo já tiver criado o mesmo pedido. Sem desconto, nenhum uso é guardado.
 */
export async function withPromoUse<T extends { isIdempotentReplay: boolean }>(
  params: { promoId: string | null; buyerUid: string },
  create: (use: { promoCodeId?: string; promoRedemptionId?: string }) => Promise<T>
): Promise<T> {
  if (!params.promoId) return create({});
  const promoRedemptionId = await reservePromoUseUseCase(params.promoId, params.buyerUid);
  try {
    const result = await create({ promoCodeId: params.promoId, promoRedemptionId });
    if (result.isIdempotentReplay) {
      await releasePromoUseUseCase(promoRedemptionId).catch(() => undefined);
    }
    return result;
  } catch (error) {
    await releasePromoUseUseCase(promoRedemptionId).catch(() => undefined);
    throw error;
  }
}

/** Pedido que expira sem pagar devolve o uso do cupom (o limite conta compras). */
export async function releaseOrderPromo(order: { promoRedemptionId?: string } | null) {
  if (order?.promoRedemptionId) await releasePromoUseUseCase(order.promoRedemptionId);
}

/**
 * Pago depois do prazo: o cupom foi usado de verdade, então o uso devolvido volta a contar. Uma falha
 * aqui não pode esconder do comprador um pedido que já foi pago.
 */
export async function restoreOrderPromo(order: { id: string; promoRedemptionId?: string }) {
  if (!order.promoRedemptionId) return;
  await restorePromoUseUseCase(order.promoRedemptionId).catch((error: unknown) => {
    console.error({ domain: 'ticketing', operation: 'restoreOrderPromo' }, 'falhou', {
      orderId: order.id,
      message: error instanceof Error ? error.message : 'unknown',
    });
  });
}
