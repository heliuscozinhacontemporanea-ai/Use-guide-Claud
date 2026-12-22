import { normalizeLocale } from '../i18n/locale';

/**
 * Texto de um erro da API para a tela: em pt-BR, a frase do servidor quando ela veio (é mais precisa);
 * nos outros idiomas, ou sem frase, o texto traduzido da ação que falhou (AGENTS.md §12.5).
 */
export function apiErrorText(error: unknown, fallbackText: string, language: string): string {
  const serverMessage = (error as { serverMessage?: unknown } | null)?.serverMessage;
  if (normalizeLocale(language) === 'pt-BR' && typeof serverMessage === 'string' && serverMessage) {
    return serverMessage;
  }
  return fallbackText;
}
