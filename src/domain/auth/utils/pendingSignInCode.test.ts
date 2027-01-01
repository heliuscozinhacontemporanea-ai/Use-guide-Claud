import { beforeEach, describe, expect, it } from 'vitest';
import { readPendingSignInCode, savePendingSignInCode } from './pendingSignInCode';

const AT = Date.parse('2026-12-24T12:00:00.000Z');
const pending = {
  email: 'ana@example.com',
  deviceToken: 'd',
  expiresAt: '2026-12-24T12:10:00.000Z',
  sentAt: AT,
  choice: null,
  sheetOpen: true,
};

describe('código pedido guardado no aparelho', () => {
  beforeEach(() => localStorage.clear());

  it('vale até vencer, e vencido some do aparelho', () => {
    savePendingSignInCode(pending);
    expect(readPendingSignInCode(AT)).toEqual(pending);
    expect(readPendingSignInCode(AT + 600_000)).toBeNull();
    expect(localStorage).toHaveLength(0);
  });

  it('conteúdo estragado não derruba a entrada', () => {
    localStorage.setItem('useguide.signInCode', '{');
    expect(readPendingSignInCode(AT)).toBeNull();
  });
});
