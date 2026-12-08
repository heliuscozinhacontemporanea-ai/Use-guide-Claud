import { describe, expect, it } from 'vitest';
import { stableErrorCode } from './stableErrorCode';

describe('stableErrorCode', () => {
  it('mantém o código estável do erro', () => {
    expect(stableErrorCode(Object.assign(new Error(), { code: 'CODE_EXPIRED' }))).toBe(
      'CODE_EXPIRED'
    );
    expect(stableErrorCode({ code: 'STEP_UP_REQUIRED' })).toBe('STEP_UP_REQUIRED');
  });

  it('o resto vira INTERNAL_ERROR, sem mostrar mensagem do SDK', () => {
    expect(stableErrorCode(new Error('Firebase: Error (auth/internal-error).'))).toBe(
      'INTERNAL_ERROR'
    );
    expect(stableErrorCode({ code: 'auth/invalid-credential' })).toBe('INTERNAL_ERROR');
    expect(stableErrorCode({ code: 'lower_case' })).toBe('INTERNAL_ERROR');
    expect(stableErrorCode({ code: 404 })).toBe('INTERNAL_ERROR');
    expect(stableErrorCode(null)).toBe('INTERNAL_ERROR');
    expect(stableErrorCode(undefined)).toBe('INTERNAL_ERROR');
  });
});
