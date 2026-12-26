import { afterEach, describe, expect, it, vi } from 'vitest';
import { TranslationUnavailableError } from '../errors/translationUnavailableError';
import type { TranslatedText } from '../types/translatedText';
import { TranslationService } from './translationService';

const NOW = new Date('2026-12-26T12:00:00.000Z');
const TEXT: TranslatedText = {
  source: { locale: 'pt-BR', text: 'Inclui água', hash: 'h1' },
  translations: {},
};

describe('TranslationService (AGENTS.md §12.6)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('traduz só os idiomas que faltam, com o hash do original', async () => {
    const translate = vi.fn(async ({ to }: { to: string }) => `texto em ${to}`);
    const service = new TranslationService({ translate }, () => NOW);
    const en = { text: 'Water', sourceHash: 'h1', updatedAt: 'antes' };
    await expect(
      service.translate({ text: { ...TEXT, translations: { en } }, attempts: 0 })
    ).resolves.toEqual({
      status: 'translated',
      sourceHash: 'h1',
      translations: {
        fr: { text: 'texto em fr', sourceHash: 'h1', updatedAt: NOW.toISOString() },
      },
    });
    expect(translate).toHaveBeenCalledExactlyOnceWith({
      text: 'Inclui água',
      from: 'pt-BR',
      to: 'fr',
    });
  });

  it.each([
    [0, 5],
    [1, 10],
    [3, 40],
    [20, 360],
  ])(
    'falha depois de %i tentativas: espera %i min, sem o texto no registro',
    async (attempts, minutes) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const translate = vi.fn().mockRejectedValue(new TranslationUnavailableError(403));
      const service = new TranslationService({ translate }, () => NOW);
      await expect(service.translate({ text: TEXT, attempts })).resolves.toEqual({
        status: 'failed',
        retryAt: new Date(NOW.getTime() + minutes * 60_000).toISOString(),
        attempts: attempts + 1,
      });
      expect(JSON.stringify(warn.mock.calls)).toContain('403');
      expect(JSON.stringify(warn.mock.calls)).not.toContain('Inclui');
    }
  );
});
