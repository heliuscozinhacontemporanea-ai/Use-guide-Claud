/** Causas dos casos que o sistema abre para a equipe (D56, D57): ninguém os pediu, e o app nunca as mostra. */
export const STAFF_CAUSE_CODES = [
  'refund_outside_app',
  'payment_unmatched_late',
  'payment_unmatched_other',
  'stripe_silent',
  'stripe_failing',
  'stripe_fee_pix',
  'stripe_fee_card',
  'stripe_fee_foreign_card',
  'payout_refused_account',
  'payout_refused_blocked',
  'payout_refused_balance',
  'payout_refused_other',
] as const;

/**
 * Causas que o sistema reconhece sozinho (D54: C1, C2, C5 e P1). São fatos, não decisões; cada código tem
 * o texto da tela nos três idiomas.
 */
export const CASE_CAUSE_CODES = [
  'ticket_with_you',
  'ticket_transfer_closed',
  'ticket_transfer_not_allowed',
  'ticket_link_pending',
  'ticket_link_expired',
  'ticket_with_other',
  'ticket_used',
  'data_mismatch',
  'payment_confirming',
  'payment_declined',
  'payment_expired',
  'payment_late_refund',
  'payment_confirmed',
  'refund_none',
  'refund_pending',
  'refund_done',
  'refund_failed',
  'purchase_canceled',
  'payout_waiting',
  'payout_claim',
  'payout_dispute',
  'payout_proof',
  'payout_refund',
  'payout_account',
  'payout_blocked',
  'payout_delayed',
  'payout_ready',
  'payout_sent',
  'payout_refunded',
  'deposit_refused',
  ...STAFF_CAUSE_CODES,
] as const;
export type CaseCauseCode = (typeof CASE_CAUSE_CODES)[number];
