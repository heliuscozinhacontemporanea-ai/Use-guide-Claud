export interface AttemptKey {
  keyFor: (current: unknown) => string;
  renew: () => void;
}

/**
 * Chave de idempotência de uma compra: repetir a mesma escolha (dois toques, rede que caiu) repete a
 * chave, e o servidor devolve a compra já criada. Mudar a escolha troca a chave.
 */
export function createAttemptKey(newKey: () => string = () => crypto.randomUUID()): AttemptKey {
  let choice: string | null = null;
  let key = '';
  return {
    keyFor(current: unknown): string {
      const serialized = JSON.stringify(current);
      if (serialized !== choice) {
        choice = serialized;
        key = newKey();
      }
      return key;
    },
    /** Compra encerrada ou abandonada: a próxima é outra, mesmo com a mesma escolha. */
    renew(): void {
      choice = null;
    },
  };
}
