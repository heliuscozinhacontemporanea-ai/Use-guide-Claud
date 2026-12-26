/** Texto escrito pelo parceiro nos idiomas do app. */
export interface LocalizedTextView {
  'pt-BR': string;
  en?: string;
  fr?: string;
}

/** Texto do parceiro no idioma da tela; sem a tradução, o português que ele escreveu. */
export function textFor(text: LocalizedTextView | null | undefined, language: string): string {
  if (!text) return '';
  const key = language === 'en' || language === 'fr' ? language : 'pt-BR';
  return text[key] || text['pt-BR'];
}

/** Texto cadastrado que o app traduz sozinho (AGENTS.md §12.6), como o servidor o guarda. */
export interface TranslatedTextView {
  source: { locale: string; text: string; hash: string };
  translations: Record<string, { text: string; sourceHash: string } | undefined>;
}

/** Texto digitado e o idioma da tela de quem escreveu. */
export interface WrittenTextPayload {
  locale: 'pt-BR' | 'en' | 'fr';
  text: string;
}

export interface ReadText {
  text: string;
  /** `translated`: veio do Google; `untranslated`: o original, porque a tradução ainda não existe. */
  state: 'original' | 'translated' | 'untranslated';
}

/** O texto no idioma da tela e de onde ele veio; sem tradução válida, o original. */
export function readTranslatedText(
  { source, translations }: TranslatedTextView,
  language: string
): ReadText {
  if (source.locale === language) return { text: source.text, state: 'original' };
  const translation = translations[language];
  return translation?.sourceHash === source.hash
    ? { text: translation.text, state: 'translated' }
    : { text: source.text, state: 'untranslated' };
}
