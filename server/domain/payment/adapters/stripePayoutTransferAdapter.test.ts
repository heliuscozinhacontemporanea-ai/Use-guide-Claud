import { describe, expect, it } from 'vitest';
import { refusedTransferOf } from './stripePayoutTransferAdapter';

const invalid = (code: string | undefined, statusCode = 400) => ({
  type: 'StripeInvalidRequestError',
  statusCode,
  code,
  message: 'acct_1 não pode receber',
});

describe('recusa de transferência do Stripe (D57)', () => {
  it.each([
    ['insufficient_capabilities_for_transfer', 'account'],
    ['balance_insufficient', 'balance'],
    ['transfers_not_allowed', 'other'],
  ])('%s é %s, sem a mensagem do Stripe', (code, reason) => {
    const refused = refusedTransferOf(invalid(code));
    expect(refused).toMatchObject({ code, reason });
    expect(refused?.message).not.toContain('acct_1');
  });

  it('recusa sem código continua sendo recusa', () => {
    expect(refusedTransferOf(invalid(undefined, 404))).toMatchObject({
      code: 'invalid_request',
      reason: 'other',
    });
  });

  it('não é recusa quando a transferência pode existir ou ninguém respondeu', () => {
    expect(refusedTransferOf(invalid('idempotency_key_in_use', 409))).toBeNull();
    expect(refusedTransferOf({ type: 'StripeIdempotencyError', statusCode: 400 })).toBeNull();
    expect(refusedTransferOf({ type: 'StripeConnectionError' })).toBeNull();
    expect(refusedTransferOf(undefined)).toBeNull();
  });
});
