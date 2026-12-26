/** A tradução não respondeu ou recusou: o original continua na tela e a fila tenta de novo. */
export class TranslationUnavailableError extends Error {
  readonly code = 'TRANSLATION_UNAVAILABLE';

  constructor(readonly httpStatus: number | null) {
    super('A tradução automática não está disponível.');
    this.name = 'TranslationUnavailableError';
  }
}
