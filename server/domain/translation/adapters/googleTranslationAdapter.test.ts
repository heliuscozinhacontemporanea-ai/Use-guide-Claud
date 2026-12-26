import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../infrastructure/firebase/adminClient', () => ({
  adminAccessToken: vi.fn().mockResolvedValue('credencial-de-teste'),
  adminProjectId: () => 'projeto-de-teste',
}));

import { GoogleTranslationAdapter } from './googleTranslationAdapter';

const REQUEST = { text: 'Inclui água', from: 'pt-BR', to: 'fr' } as const;
const answer = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe('GoogleTranslationAdapter', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('manda só o texto e os idiomas, com limite de tempo', async () => {
    const fetch = answer(200, { translations: [{ translatedText: ' Eau comprise ' }] });
    vi.stubGlobal('fetch', fetch);
    await expect(new GoogleTranslationAdapter().translate(REQUEST)).resolves.toBe('Eau comprise');
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(url).toBe(
      'https://translate.googleapis.com/v3/projects/projeto-de-teste/locations/global:translateText'
    );
    expect(JSON.parse(init.body)).toEqual({
      contents: ['Inclui água'],
      mimeType: 'text/plain',
      sourceLanguageCode: 'pt-BR',
      targetLanguageCode: 'fr',
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('recusa do Google ou resposta vazia vira erro próprio, sem o corpo da resposta', async () => {
    vi.stubGlobal('fetch', answer(403, { error: { message: 'detalhe interno' } }));
    const refused = await new GoogleTranslationAdapter().translate(REQUEST).catch((e) => e);
    expect(refused).toMatchObject({ code: 'TRANSLATION_UNAVAILABLE', httpStatus: 403 });
    expect(refused.message).not.toContain('detalhe interno');
    vi.stubGlobal('fetch', answer(200, { translations: [] }));
    await expect(new GoogleTranslationAdapter().translate(REQUEST)).rejects.toMatchObject({
      httpStatus: null,
    });
  });
});
