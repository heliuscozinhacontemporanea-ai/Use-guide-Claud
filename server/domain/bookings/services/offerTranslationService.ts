import { translatePendingTextUseCase } from '../../translation';
import type { BookingsPort } from '../ports/bookingsPort';
import { toPublicOffer } from './offerService';

const TEXTS_PER_RUN = 20;

/** Traduz o que as ofertas incluem, fora do salvamento (AGENTS.md §12.6). */
export class OfferTranslationService {
  constructor(
    private readonly port: BookingsPort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** Uma rodada da fila; devolve quantas ofertas passaram por ela. */
  async translatePending(): Promise<number> {
    const offers = await this.port.listOffersToTranslate(this.now().toISOString(), TEXTS_PER_RUN);
    for (const { id, description, translationAttempts = 0 } of offers) {
      if (!description) continue;
      const result = await translatePendingTextUseCase({
        text: description,
        attempts: translationAttempts,
      });
      const settled = await this.port.settleOfferTranslation(id, result);
      if (settled?.status === 'published' && result.status === 'translated') {
        await this.port.upsertPublicOfferProjection(toPublicOffer(settled));
      }
    }
    return offers.length;
  }
}
