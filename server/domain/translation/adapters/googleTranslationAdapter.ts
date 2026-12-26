import { adminAccessToken, adminProjectId } from '../../../infrastructure/firebase/adminClient';
import type { Locale } from '../../../shared/kernel/locale';
import { TranslationUnavailableError } from '../errors/translationUnavailableError';
import type { MachineTranslationPort } from '../ports/machineTranslationPort';

const TIMEOUT_MS = 10_000;

/**
 * Cloud Translation v3 (D5), com a conta do servidor e sem chave de API.
 * Referência: https://docs.cloud.google.com/translate/docs/reference/rest/v3/projects.locations/translateText
 */
export class GoogleTranslationAdapter implements MachineTranslationPort {
  async translate({ text, from, to }: { text: string; from: Locale; to: Locale }): Promise<string> {
    const response = await fetch(
      `https://translate.googleapis.com/v3/projects/${adminProjectId()}/locations/global:translateText`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${await adminAccessToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [text],
          mimeType: 'text/plain',
          sourceLanguageCode: from,
          targetLanguageCode: to,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (!response.ok) throw new TranslationUnavailableError(response.status);
    const body = (await response.json()) as { translations?: Array<{ translatedText?: string }> };
    const translated = body.translations?.[0]?.translatedText?.trim();
    if (!translated) throw new TranslationUnavailableError(null);
    return translated;
  }
}
