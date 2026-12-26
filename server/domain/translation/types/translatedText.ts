import type { Locale } from '../../../shared/kernel/locale';

/**
 * Texto cadastrado que o app traduz sozinho (AGENTS.md §12.6). `source` é o que a pessoa escreveu, no idioma
 * em que estava usando o app; uma tradução só vale enquanto `sourceHash` for o `hash` do original.
 */
export interface TranslatedText {
  source: { locale: Locale; text: string; hash: string };
  translations: Partial<Record<Locale, TextTranslation>>;
}

export interface TextTranslation {
  text: string;
  sourceHash: string;
  updatedAt: string;
}

/** O que a pessoa digitou e em que idioma estava a tela. */
export interface WrittenText {
  locale: Locale;
  text: string;
}

/**
 * Fila da tradução, no próprio registro: gravada junto com o texto, ela não se perde nem fala de um texto
 * que não existe. `dueAt` nulo: nada a traduzir.
 */
export interface TranslationQueueState {
  translationDueAt?: string | null;
  translationAttempts?: number;
}

/** Texto esperando tradução e quantas rodadas já falharam. */
export interface PendingTranslation {
  text: TranslatedText;
  attempts: number;
}

export type TranslationResult =
  | { status: 'translated'; sourceHash: string; translations: TranslatedText['translations'] }
  | { status: 'failed'; retryAt: string; attempts: number };
