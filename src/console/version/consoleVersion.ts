import { CONSOLE_VERSION_FILE } from './consoleVersionFile';

/** De quanto em quanto tempo a aba aberta confere se há versão nova (D47). */
export const CONSOLE_VERSION_CHECK_MS = 10 * 60 * 1000;
const CHECK_TIMEOUT_MS = 10_000;

/**
 * O arquivo de entrada que esta aba carregou: o `<script type="module">` que o build põe no
 * console.html. No desenvolvimento local é o `main.tsx`, e não há arquivo de versão para comparar.
 */
export function loadedConsoleEntry(doc: Document = document): string | null {
  const src = doc.querySelector('script[type="module"][src]')?.getAttribute('src');
  return src ? new URL(src, window.location.href).pathname : null;
}

/** O arquivo de entrada publicado agora; `null` quando não dá para saber (sem rede, sem o arquivo). */
export async function fetchPublishedConsoleEntry(
  fetcher: typeof fetch = (input, init) => fetch(input, init)
): Promise<string | null> {
  try {
    // `t` e `no-store`: nem o navegador nem a CDN devolvem a cópia de antes da publicação.
    const response = await fetcher(`/${CONSOLE_VERSION_FILE}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const body: unknown = await response.json();
    if (typeof body !== 'object' || body === null || !('entry' in body)) return null;
    return typeof body.entry === 'string' ? body.entry : null;
  } catch {
    return null;
  }
}

/** Há versão nova só quando as duas são conhecidas e diferentes. */
export function isNewConsoleVersion(loaded: string | null, published: string | null): boolean {
  return loaded !== null && published !== null && loaded !== published;
}
