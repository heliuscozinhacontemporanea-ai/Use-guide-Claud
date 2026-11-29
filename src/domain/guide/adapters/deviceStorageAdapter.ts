/**
 * Leitura e gravação no aparelho (localStorage). Pode faltar (aba anônima, dados bloqueados): aí lê
 * vazio e não grava, sem quebrar a tela (DESIGN.md, armazenamento do navegador).
 */
export function readDeviceJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeDeviceJson(key: string, value: unknown): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sem armazenamento: a escolha vale só enquanto a página estiver aberta.
  }
}
