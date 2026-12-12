import { describe, expect, it } from 'vitest';
import { staffAuthErrorCode } from './staffAuthErrorCode';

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
    ['auth/invalid-action-code', 'LINK_INVALID'],
    ['auth/expired-action-code', 'LINK_INVALID'],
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
