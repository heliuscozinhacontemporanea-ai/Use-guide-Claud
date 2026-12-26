import { translateOffersUseCase } from '../../../domain/bookings';
import { translateTicketTypesUseCase } from '../../../domain/ticketing';

/** Rodada da fila de tradução dos textos de quem vende (AGENTS.md §12.6): lotes e ofertas. */
export async function translatePendingTextsApplicationUseCase(): Promise<{
  lots: number;
  offers: number;
}> {
  const lots = await translateTicketTypesUseCase();
  const offers = await translateOffersUseCase();
  return { lots, offers };
}
