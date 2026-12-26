import type { MachineTranslationPort } from '../ports/machineTranslationPort';
import type {
  PendingTranslation,
  TranslatedText,
  TranslationResult,
} from '../types/translatedText';
import { localesToTranslate } from '../utils/translatedText';

const FIRST_RETRY_MS = 5 * 60_000;
const LAST_RETRY_MS = 6 * 60 * 60_000;

/** Traduz só os idiomas que faltam (AGENTS.md §12.6). */
export class TranslationService {
  constructor(
    private readonly translator: MachineTranslationPort,
    private readonly now: () => Date = () => new Date()
  ) {}

  async translate({ text, attempts }: PendingTranslation): Promise<TranslationResult> {
    const { source } = text;
    try {
      const translations: TranslatedText['translations'] = {};
      for (const locale of localesToTranslate(text)) {
        translations[locale] = {
          text: await this.translator.translate({
            text: source.text,
            from: source.locale,
            to: locale,
          }),
          sourceHash: source.hash,
          updatedAt: this.now().toISOString(),
        };
      }
      return { status: 'translated', sourceHash: source.hash, translations };
    } catch (error: unknown) {
      // Espera cada vez mais (até 6 h): serviço desligado ou sem permissão não vira uma chamada por rodada.
      const wait = Math.min(FIRST_RETRY_MS * 2 ** attempts, LAST_RETRY_MS);
      console.warn({ domain: 'translation', operation: 'translate' }, 'tradução adiada', {
        name: error instanceof Error ? error.name : 'UnknownError',
        httpStatus: (error as { httpStatus?: number | null }).httpStatus ?? null,
        attempts: attempts + 1,
      });
      return {
        status: 'failed',
        retryAt: new Date(this.now().getTime() + wait).toISOString(),
        attempts: attempts + 1,
      };
    }
  }
}
