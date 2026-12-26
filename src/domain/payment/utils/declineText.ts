export type DeclineReason =
  | 'generic'
  | 'funds'
  | 'expired'
  | 'details'
  | 'limit'
  | 'authentication'
  | 'pixUnavailable'
  | 'notStarted';

/**
 * Motivo da recusa que dá para dizer a quem paga. Cartão perdido, roubado ou com suspeita de fraude fica no
 * aviso geral, como o Stripe pede: https://docs.stripe.com/declines/codes
 */
const REASONS: Record<string, DeclineReason> = {
  insufficient_funds: 'funds',
  card_velocity_exceeded: 'funds',
  withdrawal_count_limit_exceeded: 'funds',
  expired_card: 'expired',
  invalid_expiry_month: 'expired',
  invalid_expiry_year: 'expired',
  incorrect_cvc: 'details',
  invalid_cvc: 'details',
  incorrect_number: 'details',
  invalid_number: 'details',
  invalid_account: 'details',
  incorrect_zip: 'details',
  card_decline_rate_limit_exceeded: 'limit',
  pin_try_exceeded: 'limit',
  authentication_required: 'authentication',
  payment_intent_authentication_failure: 'authentication',
  PIX_UNAVAILABLE: 'pixUnavailable',
  PAYMENT_NOT_STARTED: 'notStarted',
};

export const declineReasonOf = (code: string | null): DeclineReason =>
  (code && REASONS[code]) || 'generic';
