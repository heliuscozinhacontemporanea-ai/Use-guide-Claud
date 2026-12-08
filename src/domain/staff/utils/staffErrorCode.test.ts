import { describe, expect, it } from 'vitest';
import { StaffSessionError } from '../types/staffSession';
import { staffAuthErrorCode } from './staffAuthErrorCode';
import { staffErrorCode } from './staffErrorCode';

describe('staffErrorCode', () => {
  it('mantém o código estável do erro', () => {
    expect(staffErrorCode(new StaffSessionError('CODE_EXPIRED'))).toBe('CODE_EXPIRED');
    expect(staffErrorCode({ code: 'STEP_UP_REQUIRED' })).toBe('STEP_UP_REQUIRED');
  });

  it('o resto vira INTERNAL_ERROR, sem mostrar mensagem do SDK', () => {
    expect(staffErrorCode(new Error('Firebase: Error (auth/internal-error).'))).toBe(
      'INTERNAL_ERROR'
    );
    expect(staffErrorCode({ code: 'auth/invalid-credential' })).toBe('INTERNAL_ERROR');
    expect(staffErrorCode({ code: 'lower_case' })).toBe('INTERNAL_ERROR');
    expect(staffErrorCode(null)).toBe('INTERNAL_ERROR');
    expect(staffErrorCode(undefined)).toBe('INTERNAL_ERROR');
  });
});

describe('staffAuthErrorCode', () => {
  it.each([
    ['auth/invalid-credential', 'INVALID_CREDENTIALS'],
    ['auth/user-not-found', 'INVALID_CREDENTIALS'],
    ['auth/user-disabled', 'ACCOUNT_DISABLED'],
    ['auth/invalid-verification-code', 'INVALID_CODE'],
    ['auth/code-expired', 'CODE_EXPIRED'],
    ['auth/totp-challenge-timeout', 'CODE_EXPIRED'],
    ['auth/unverified-email', 'EMAIL_NOT_VERIFIED'],
    ['auth/too-many-requests', 'RATE_LIMITED'],
    ['auth/requires-recent-login', 'UNAUTHENTICATED'],
    ['auth/network-request-failed', 'NETWORK'],
    ['auth/tenant-id-mismatch', 'STAFF_UNAVAILABLE'],
  ])('%s → %s', (firebaseCode, code) => {
    expect(staffAuthErrorCode({ code: firebaseCode })).toBe(code);
  });

  it('código desconhecido ou sem código → INTERNAL_ERROR', () => {
    expect(staffAuthErrorCode({ code: 'auth/algo-novo' })).toBe('INTERNAL_ERROR');
    expect(staffAuthErrorCode(new Error('x'))).toBe('INTERNAL_ERROR');
  });
});
