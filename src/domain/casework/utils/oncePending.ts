const pending = new Map<string, Promise<unknown>>();

/**
 * Pedidos iguais ao mesmo tempo (duas telas, StrictMode) dividem a mesma resposta: cada leitura de ficha
 * vira uma entrada na Auditoria, e uma abertura não pode virar duas.
 */
export function oncePending<T>(key: string, load: () => Promise<T>): Promise<T> {
  const running = pending.get(key) as Promise<T> | undefined;
  if (running) return running;
  const promise = load().finally(() => pending.delete(key));
  pending.set(key, promise);
  return promise;
}
