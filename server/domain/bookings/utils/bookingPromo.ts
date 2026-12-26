import {
  computePromoDiscount,
  getPromoCodeForCheckoutUseCase,
  releasePromoUseUseCase,
  reservePromoUseUseCase,
  restorePromoUseUseCase,
} from '../../promotions';
import type { LineDiscounts } from './bookingPricing';

type CheckoutPromo = Awaited<ReturnType<typeof getPromoCodeForCheckoutUseCase>>;

/** Cupom informado na reserva que vale para a oferta; lança o motivo quando não vale. */
export function loadBookingPromo(code: string | undefined, offerId: string, buyerUid: string) {
  if (!code) return Promise.resolve(null);
  return getPromoCodeForCheckoutUseCase({ code, target: { kind: 'offer', id: offerId }, buyerUid });
}

/**
 * Desconto do cupom: por pessoa ou unidade nas opções que valem (ou uma vez por reserva, no valor fixo).
 * No aluguel, vale sobre o total do período; caução não entra (aprovado em 2026-11-08).
 */
export function bookingPromoDiscounts(applied: CheckoutPromo | null): LineDiscounts | undefined {
  if (!applied) return undefined;
  return (lines) =>
    computePromoDiscount(
      applied.promo,
      applied.optionIds,
      lines.map((line) => ({
        optionId: line.priceOptionId,
        unitPriceMinor: line.unitAmountMinor,
        quantity: line.quantity,
      }))
    );
}

/** Guarda o uso do cupom antes de criar a reserva e o devolve se ela não for criada. */
export async function withBookingPromoUse<T>(
  params: { promoId: string | null; buyerUid: string },
  create: (use: { promoCodeId?: string; promoRedemptionId?: string }) => Promise<T>
): Promise<T> {
  if (!params.promoId) return create({});
  const promoRedemptionId = await reservePromoUseUseCase(params.promoId, params.buyerUid);
  try {
    return await create({ promoCodeId: params.promoId, promoRedemptionId });
  } catch (error) {
    await releasePromoUseUseCase(promoRedemptionId).catch(() => undefined);
    throw error;
  }
}

/** Reserva que expira ou é desfeita sem pagamento devolve o uso do cupom. */
export async function releaseBookingPromo(booking: { promoRedemptionId?: string }) {
  if (booking.promoRedemptionId) await releasePromoUseUseCase(booking.promoRedemptionId);
}

/**
 * Paga depois do prazo: o uso devolvido volta a contar. Uma falha aqui não pode esconder do comprador
 * uma reserva que já foi paga.
 */
export async function restoreBookingPromo(booking: { id: string; promoRedemptionId?: string }) {
  if (!booking.promoRedemptionId) return;
  await restorePromoUseUseCase(booking.promoRedemptionId).catch((error: unknown) => {
    console.error({ domain: 'bookings', operation: 'restoreBookingPromo' }, 'falhou', {
      bookingId: booking.id,
      message: error instanceof Error ? error.message : 'unknown',
    });
  });
}
