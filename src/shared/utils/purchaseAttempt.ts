import { type AttemptKey, createAttemptKey } from './attemptKey';
import { stableErrorCode } from './stableErrorCode';

export interface PurchaseAttempt extends AttemptKey {
  /** Compra aberta com outra escolha, que ainda segura o estoque; `null` quando não há. */
  leftBehind: (key: string) => string | null;
  opened: (key: string, purchaseId: string) => void;
  released: () => void;
}

/** Tentativa de compra que lembra do que ficou guardado, para soltar quando a escolha muda (B137). */
export function createPurchaseAttempt(newKey?: () => string): PurchaseAttempt {
  const keys = createAttemptKey(newKey);
  let held: { key: string; purchaseId: string } | null = null;
  return {
    keyFor: keys.keyFor,
    renew() {
      keys.renew();
      held = null;
    },
    leftBehind: (key) => (held && held.key !== key ? held.purchaseId : null),
    opened(key, purchaseId) {
      held = { key, purchaseId };
    },
    released() {
      held = null;
    },
  };
}

/**
 * A escolha mudou: solta a compra anterior antes de guardar a nova. Só interrompe quando a anterior já
 * está paga ou em análise; se a rede falhar, ela vence sozinha no prazo.
 */
export async function releaseLeftBehind(
  attempt: PurchaseAttempt,
  key: string,
  release: (purchaseId: string) => Promise<unknown>
): Promise<void> {
  const purchaseId = attempt.leftBehind(key);
  if (!purchaseId) return;
  try {
    await release(purchaseId);
  } catch (err: unknown) {
    if (stableErrorCode(err) === 'PAYMENT_ALREADY_STARTED') throw err;
  }
  attempt.released();
}
