import { createHash } from 'node:crypto';

/** ID determinístico: a mesma tentativa (comprador + chave de idempotência) sempre cai no mesmo pedido. */
export function buildTicketOrderId(buyerId: string, idempotencyKey: string): string {
  const digest = createHash('sha256').update(`${buyerId}:${idempotencyKey}`).digest('hex');
  return `to_${digest.slice(0, 32)}`;
}
