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
