/** Motivos de lista fechada (AGENTS.md §7.10 A09); a tela traduz pelo código. */
export const CASE_FORWARD_REASONS = [
  'above_limit',
  'parties_disagree',
  'fraud_suspected',
  'money',
  'legal',
  'no_return',
  'other',
] as const;
export type CaseForwardReason = (typeof CASE_FORWARD_REASONS)[number];

export const RETURN_REQUEST_REASONS = ['wrong_person', 'not_recognized', 'other'] as const;
export type ReturnRequestReason = (typeof RETURN_REQUEST_REASONS)[number];

export const MANUAL_RETURN_REASONS = [
  'no_answer',
  'answer_without_ground',
  'account_taken',
] as const;
export type ManualReturnReason = (typeof MANUAL_RETURN_REASONS)[number];

export const APP_FAILURE_REASONS = [
  'ticket_not_issued',
  'ticket_wrong_data',
  'app_unavailable',
  'other',
] as const;
export type AppFailureReason = (typeof APP_FAILURE_REASONS)[number];

export const CASE_REOPEN_REASONS = ['new_information', 'wrong_decision', 'requested'] as const;
export type CaseReopenReason = (typeof CASE_REOPEN_REASONS)[number];

/** Por onde a pessoa falou quando a equipe registrou o contato. */
export const CASE_CONTACT_CHANNELS = ['whatsapp', 'email', 'phone'] as const;
export type CaseContactChannel = (typeof CASE_CONTACT_CHANNELS)[number];

/** Por que o Pix pedido não foi aprovado (D56). */
export const PIX_DECLINE_REASONS = ['return_again', 'does_not_match', 'other'] as const;
export type PixDeclineReason = (typeof PIX_DECLINE_REASONS)[number];

/** O que o banco mostrou ao digitar a chave: ninguém paga, e o comprador informa outra (D56). */
export const PIX_KEY_PROBLEMS = ['other_name', 'key_not_found'] as const;
export type PixKeyProblem = (typeof PIX_KEY_PROBLEMS)[number];

/** Por que a equipe não defende a venda no banco (D56). */
export const DISPUTE_ACCEPT_REASONS = ['buyer_right', 'no_evidence', 'other'] as const;
export type DisputeAcceptReason = (typeof DISPUTE_ACCEPT_REASONS)[number];

/** Fim da contestação perdida sem entrada registrada (D16): quem fica sem o valor, e por quê. */
export const DISPUTE_CONCLUSIONS = ['no_proof', 'proof_outside_app'] as const;
export type DisputeConclusion = (typeof DISPUTE_CONCLUSIONS)[number];

/** Por que o dinheiro saiu pelo painel do Stripe, sem passar pelo app (D56). */
export const OUTSIDE_REFUND_REASONS = ['buyer_asked', 'agreement', 'by_mistake', 'other'] as const;
export type OutsideRefundReason = (typeof OUTSIDE_REFUND_REASONS)[number];
