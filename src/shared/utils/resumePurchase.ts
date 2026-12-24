/** Por quanto tempo uma compra que ficou pela metade continua em Pendentes (D56). */
export const RESUME_WINDOW_MS = 24 * 60 * 60_000;

/** Uma compra vista pela retomada, seja ingresso ou reserva. */
export interface LeftPurchase {
  id: string;
  /** Evento ou oferta: a compra mais nova dele vale pelas anteriores. */
  listingId: string;
  createdAt: string;
  serviceStartsAt?: string;
  /** O tempo de pagar acabou sem nada cobrado. */
  expired: boolean;
  expiresAt?: string | null;
}

/** O que dá para fazer com a compra parada: `choice` é a escolha que o anúncio reabre. */
export type ResumeCheck<Choice> =
  { state: 'open'; choice: Choice | null } | { state: 'soldOut' | 'tooFew' };

/**
 * Compras que a pessoa ainda pode continuar: venceram há menos de 24 h, o serviço não começou e nada
 * mais novo foi comprado, pago ou cancelado no mesmo anúncio.
 */
export function resumableIds(purchases: LeftPurchase[], now: Date): Set<string> {
  const newest = new Map<string, LeftPurchase>();
  for (const purchase of purchases) {
    const known = newest.get(purchase.listingId);
    if (!known || purchase.createdAt > known.createdAt) newest.set(purchase.listingId, purchase);
  }
  const nowMs = now.getTime();
  return new Set(
    [...newest.values()]
      .filter(
        ({ expired, expiresAt, createdAt, serviceStartsAt }) =>
          expired &&
          nowMs - Date.parse(expiresAt ?? createdAt) < RESUME_WINDOW_MS &&
          (!serviceStartsAt || Date.parse(serviceStartsAt) > nowMs)
      )
      .map(({ id }) => id)
  );
}
