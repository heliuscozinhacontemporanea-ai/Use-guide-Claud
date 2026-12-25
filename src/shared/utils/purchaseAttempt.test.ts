import { describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../infrastructure/firebase/apiResponse';
import { createPurchaseAttempt, releaseLeftBehind } from './purchaseAttempt';

const newAttempt = () => {
  let next = 0;
  return createPurchaseAttempt(() => `chave-${++next}`);
};

describe('tentativa de compra (B137)', () => {
  it('a mesma escolha usa a mesma chave; outra escolha, outra chave', () => {
    const attempt = newAttempt();
    const first = attempt.keyFor({ quantity: 1 });
    expect(attempt.keyFor({ quantity: 1 })).toBe(first);
    expect(attempt.keyFor({ quantity: 2 })).not.toBe(first);
  });

  it('solta a compra anterior só quando a escolha muda, uma vez só', async () => {
    const attempt = newAttempt();
    const release = vi.fn(async () => undefined);
    const first = attempt.keyFor({ quantity: 1 });
    await releaseLeftBehind(attempt, first, release);
    attempt.opened(first, 'ord-1');
    await releaseLeftBehind(attempt, first, release);
    expect(release).not.toHaveBeenCalled();

    const second = attempt.keyFor({ quantity: 2 });
    await releaseLeftBehind(attempt, second, release);
    await releaseLeftBehind(attempt, second, release);
    expect(release).toHaveBeenCalledExactlyOnceWith('ord-1');
  });

  it('anterior já paga: interrompe; falha de rede: segue, e ela vence no prazo', async () => {
    const attempt = newAttempt();
    attempt.opened(attempt.keyFor({ quantity: 1 }), 'ord-1');
    const other = attempt.keyFor({ quantity: 2 });
    const paid = vi.fn().mockRejectedValue(new ApiRequestError('PAYMENT_ALREADY_STARTED'));
    await expect(releaseLeftBehind(attempt, other, paid)).rejects.toThrow(
      'PAYMENT_ALREADY_STARTED'
    );
    const offline = vi.fn().mockRejectedValue(new ApiRequestError('INTERNAL_ERROR'));
    await expect(releaseLeftBehind(attempt, other, offline)).resolves.toBeUndefined();
  });

  it('recomeçar esquece a compra encerrada', async () => {
    const attempt = newAttempt();
    attempt.opened(attempt.keyFor({ quantity: 1 }), 'ord-1');
    attempt.renew();
    expect(attempt.leftBehind(attempt.keyFor({ quantity: 1 }))).toBeNull();
  });
});
