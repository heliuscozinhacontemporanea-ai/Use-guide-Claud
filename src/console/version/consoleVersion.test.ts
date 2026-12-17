import { describe, expect, it, vi } from 'vitest';
import {
  fetchPublishedConsoleEntry,
  isNewConsoleVersion,
  loadedConsoleEntry,
} from './consoleVersion';

const reply = (body: string, init: ResponseInit = {}) =>
  vi.fn<typeof fetch>().mockResolvedValue(new Response(body, init));

describe('versão que a aba carregou (D47)', () => {
  it('é o script de entrada do console.html, sem o endereço do site', () => {
    const doc = document.implementation.createHTMLDocument();
    doc.head.innerHTML =
      '<script>/* guarda */</script><script type="module" crossorigin src="/assets/console-abc.js"></script>';
    expect(loadedConsoleEntry(doc)).toBe('/assets/console-abc.js');
  });

  it('sem o script (teste, página sem build), não sabe', () => {
    expect(loadedConsoleEntry(document.implementation.createHTMLDocument())).toBeNull();
  });
});

describe('versão publicada (D47)', () => {
  it('lê o arquivo sem cópia guardada e com prazo', async () => {
    const fetcher = reply('{"entry":"/assets/console-new.js"}');
    expect(await fetchPublishedConsoleEntry(fetcher)).toBe('/assets/console-new.js');
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(String(url)).toMatch(/^\/console-version\.json\?t=\d+$/);
    expect(init).toMatchObject({ cache: 'no-store' });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it.each([
    ['sem o arquivo', reply('', { status: 404 })],
    ['o HTML no lugar do arquivo (desenvolvimento local)', reply('<!doctype html><html></html>')],
    ['sem a entrada', reply('{"version":1}')],
    ['entrada que não é texto', reply('{"entry":42}')],
    ['sem rede', vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline'))],
  ])('%s: não sabe', async (_case, fetcher) => {
    expect(await fetchPublishedConsoleEntry(fetcher)).toBeNull();
  });
});

describe('há versão nova', () => {
  it.each([
    ['/assets/a.js', '/assets/b.js', true],
    ['/assets/a.js', '/assets/a.js', false],
    [null, '/assets/b.js', false],
    ['/assets/a.js', null, false],
  ])('carregada %s, publicada %s → %s', (loaded, published, expected) => {
    expect(isNewConsoleVersion(loaded, published)).toBe(expected);
  });
});
