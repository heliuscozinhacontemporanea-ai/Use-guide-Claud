import { getOfferTranslationService } from '../factory';

/** Uma rodada da tradução das ofertas; devolve quantas passaram por ela. */
export async function translateOffersUseCase(): Promise<number> {
  return getOfferTranslationService().translatePending();
}
