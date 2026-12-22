import { afterEach, describe, expect, it, vi } from 'vitest';
import { MetNorwayAdapter } from './metNorwayAdapter';
import { OpenMeteoAdapter } from './openMeteoAdapter';

describe('identificação nos serviços de clima (AGENTS.md §7.9)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['MET Norway', () => new MetNorwayAdapter().fetchWindData('-2.79', '-40.51')],
    ['Open-Meteo', () => new OpenMeteoAdapter().fetchWindData('-2.79', '-40.51')],
  ])('%s recebe o nome e o site do Use Guide', async (_name, request) => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await request().catch(() => undefined);
    const headers = fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers['User-Agent']).toMatch(/^UseGuide\/\S+ https:\/\/useguide\.com\.br$/);
  });
});
