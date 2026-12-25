import { describe, expect, it } from 'vitest';
import { createAttemptKey } from './attemptKey';

describe('chave da tentativa de compra', () => {
  const start = () => {
    let count = 0;
    return createAttemptKey(() => {
      count += 1;
      return `chave-${count}`;
    });
  };

  it('repete a chave enquanto a escolha é a mesma', () => {
    const attempt = start();
    expect(attempt.keyFor({ items: [1] })).toBe('chave-1');
    expect(attempt.keyFor({ items: [1] })).toBe('chave-1');
  });

  it('troca a chave quando a escolha muda ou a compra termina', () => {
    const attempt = start();
    attempt.keyFor({ items: [1] });
    expect(attempt.keyFor({ items: [2] })).toBe('chave-2');
    attempt.renew();
    expect(attempt.keyFor({ items: [2] })).toBe('chave-3');
  });
});
