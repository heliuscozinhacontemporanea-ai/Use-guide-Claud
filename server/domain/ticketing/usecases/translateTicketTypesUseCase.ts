import { ticketTypeTranslationService } from '../factory';

/** Uma rodada da tradução dos lotes; devolve quantos passaram por ela. */
export async function translateTicketTypesUseCase(): Promise<number> {
  return ticketTypeTranslationService.translatePending();
}
