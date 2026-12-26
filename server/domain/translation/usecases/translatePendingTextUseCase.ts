import { translationService } from '../factory';
import type { PendingTranslation, TranslationResult } from '../types/translatedText';

/** Uma rodada de tradução de um texto da fila: as traduções que faltavam ou quando tentar de novo. */
export function translatePendingTextUseCase(
  pending: PendingTranslation
): Promise<TranslationResult> {
  return translationService.translate(pending);
}
