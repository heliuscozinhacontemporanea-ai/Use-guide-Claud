/** Código do Firebase Auth → código estável do console (textos em `errors.*`, §12.5). */
const CODES: Record<string, string> = {
  'auth/invalid-credential': 'INVALID_CREDENTIALS',
  'auth/invalid-login-credentials': 'INVALID_CREDENTIALS',
  'auth/wrong-password': 'INVALID_CREDENTIALS',
  'auth/user-not-found': 'INVALID_CREDENTIALS',
  'auth/invalid-email': 'INVALID_CREDENTIALS',
  'auth/user-disabled': 'ACCOUNT_DISABLED',
  'auth/invalid-verification-code': 'INVALID_CODE',
  'auth/missing-code': 'INVALID_CODE',
  'auth/code-expired': 'CODE_EXPIRED',
  'auth/session-expired': 'CODE_EXPIRED',
  'auth/totp-challenge-timeout': 'CODE_EXPIRED',
  'auth/missing-verification-id': 'CODE_EXPIRED',
  'auth/weak-password': 'WEAK_PASSWORD',
  'auth/password-does-not-meet-requirements': 'WEAK_PASSWORD',
  'auth/unverified-email': 'EMAIL_NOT_VERIFIED',
  'auth/invalid-phone-number': 'INVALID_PHONE',
  'auth/missing-phone-number': 'INVALID_PHONE',
  'auth/invalid-action-code': 'LINK_INVALID',
  'auth/expired-action-code': 'LINK_INVALID',
  'auth/network-request-failed': 'NETWORK',
  'auth/too-many-requests': 'RATE_LIMITED',
  'auth/quota-exceeded': 'RATE_LIMITED',
  'auth/requires-recent-login': 'UNAUTHENTICATED',
  'auth/user-token-expired': 'UNAUTHENTICATED',
  'auth/invalid-custom-token': 'UNAUTHENTICATED',
  'auth/user-mismatch': 'UNAUTHENTICATED',
  'auth/invalid-tenant-id': 'STAFF_UNAVAILABLE',
  'auth/tenant-id-mismatch': 'STAFF_UNAVAILABLE',
  'auth/operation-not-allowed': 'STAFF_UNAVAILABLE',
};

export function staffAuthErrorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return (typeof code === 'string' && CODES[code]) || 'INTERNAL_ERROR';
}
