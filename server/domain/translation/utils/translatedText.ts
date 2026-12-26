import { createHash } from 'node:crypto';
import { type Locale, SUPPORTED_LOCALES } from '../../../shared/kernel/locale';
import type {
  TranslatedText,
  TranslationQueueState,
  TranslationResult,
  WrittenText,
} from '../types/translatedText';

const normalized = (text: string) => text.normalize('NFC').replace(/\r\n/g, '\n').trim();

const hashOf = (text: string) => createHash('sha256').update(text).digest('hex');

/** O texto no idioma pedido; sem a tradução dele, o original. */
export function translatedTextFor(text: TranslatedText, locale: Locale): string {
  if (text.source.locale === locale) return text.source.text;
  const translation = text.translations[locale];
  return translation?.sourceHash === text.source.hash ? translation.text : text.source.text;
}

/**
 * Texto novo a partir do que a pessoa salvou: vira o original no idioma dela, sem as traduções antigas.
 * Devolve o anterior quando nada mudou na versão que ela estava vendo, para salvar o formulário não trocar
 * o original por uma tradução. Vazio apaga.
 */
export function writeTranslatedText(
  previous: TranslatedText | undefined,
  written: WrittenText
): TranslatedText | undefined {
  const text = normalized(written.text);
  if (!text) return undefined;
  if (previous && translatedTextFor(previous, written.locale) === text) return previous;
  return { source: { locale: written.locale, text, hash: hashOf(text) }, translations: {} };
}

/** Idiomas do app que ainda não têm a tradução deste original. */
export function localesToTranslate({ source, translations }: TranslatedText): Locale[] {
  return SUPPORTED_LOCALES.filter(
    (locale) => locale !== source.locale && translations[locale]?.sourceHash !== source.hash
  );
}

/** Marca da fila gravada junto com o texto: na hora, se falta alguma tradução. */
export function translationQueueFor(
  text: TranslatedText | undefined,
  nowIso: string
): Required<TranslationQueueState> {
  const pending = text !== undefined && localesToTranslate(text).length > 0;
  return { translationDueAt: pending ? nowIso : null, translationAttempts: 0 };
}

/**
 * O que gravar depois de uma rodada; `null` quando o texto mudou no meio do caminho: a tradução fala de
 * outro texto, e a mudança já entrou na fila sozinha.
 */
export function settleTranslation(
  current: TranslatedText | undefined,
  result: TranslationResult
): (Required<TranslationQueueState> & { text?: TranslatedText }) | null {
  if (result.status === 'failed') {
    return { translationDueAt: result.retryAt, translationAttempts: result.attempts };
  }
  if (current?.source.hash !== result.sourceHash) return null;
  return {
    text: { ...current, translations: { ...current.translations, ...result.translations } },
    translationDueAt: null,
    translationAttempts: 0,
  };
}

/** Leitura do Firestore: só o formato certo vira texto. */
export function parseTranslatedText(raw: unknown): TranslatedText | undefined {
  const { source, translations } = (raw ?? {}) as Partial<TranslatedText>;
  if (typeof source?.text !== 'string' || typeof source.hash !== 'string') return undefined;
  if (!SUPPORTED_LOCALES.includes(source.locale)) return undefined;
  return {
    source: { locale: source.locale, text: source.text, hash: source.hash },
    translations: translations ?? {},
  };
}
