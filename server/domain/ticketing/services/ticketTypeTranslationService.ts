import { translatePendingTextUseCase } from '../../translation';
import type { TicketingPort } from '../ports/ticketingPort';

const TEXTS_PER_RUN = 20;

/** Traduz o que os lotes oferecem, fora do salvamento (AGENTS.md §12.6). */
export class TicketTypeTranslationService {
  constructor(
    private readonly port: TicketingPort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** Uma rodada da fila; devolve quantos lotes passaram por ela. */
  async translatePending(): Promise<number> {
    const lots = await this.port.listTicketTypesToTranslate(
      this.now().toISOString(),
      TEXTS_PER_RUN
    );
    for (const { id, description, translationAttempts = 0 } of lots) {
      if (!description) continue;
      const result = await translatePendingTextUseCase({
        text: description,
        attempts: translationAttempts,
      });
      await this.port.settleTicketTypeTranslation(id, result);
    }
    return lots.length;
  }
}
