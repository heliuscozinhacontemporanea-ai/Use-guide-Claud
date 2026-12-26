import { describe, expect, it } from 'vitest';
import { declineReasonOf } from './declineText';

describe('declineReasonOf', () => {
  it.each([
    ['insufficient_funds', 'funds'],
    ['expired_card', 'expired'],
    ['incorrect_cvc', 'details'],
    ['card_decline_rate_limit_exceeded', 'limit'],
    ['authentication_required', 'authentication'],
    ['PIX_UNAVAILABLE', 'pixUnavailable'],
    ['PAYMENT_NOT_STARTED', 'notStarted'],
  ])('%s vira %s', (code, reason) => {
    expect(declineReasonOf(code)).toBe(reason);
  });

  // Como o Stripe pede: quem paga só sabe que o banco não aprovou.
  it.each(['lost_card', 'stolen_card', 'fraudulent', 'pickup_card', 'codigo_novo', null])(
    '%s fica no aviso geral',
    (code) => {
      expect(declineReasonOf(code)).toBe('generic');
    }
  );
});
