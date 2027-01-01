import type { TicketType } from '../types/ticketingTypes';

/** Ordem dos lotes para o comprador e para o parceiro: a escolhida no cadastro; no empate, o menor preço. */
export function compareLots(
  a: Pick<TicketType, 'sortOrder' | 'priceMinor' | 'createdAt'>,
  b: Pick<TicketType, 'sortOrder' | 'priceMinor' | 'createdAt'>
): number {
  return (
    a.sortOrder - b.sortOrder ||
    a.priceMinor - b.priceMinor ||
    a.createdAt.localeCompare(b.createdAt)
  );
}
