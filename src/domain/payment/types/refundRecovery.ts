export const PIX_KEY_KINDS = ['email', 'phone', 'random'] as const;
export type PixKeyKind = (typeof PIX_KEY_KINDS)[number];

/**
 * Dinheiro que não chegou pelo Stripe, como quem recebe vê: espelha a resposta de `/api/refund-recoveries`.
 * É o reembolso de quem comprou (D56) ou, em `partner_share`, a parte de quem vendeu (D57).
 */
export interface MyRefundRecovery {
  id: string;
  sourceKind: 'ticket' | 'booking' | 'late_payment' | 'claim' | 'partner_share';
  referenceType: string;
  referenceId: string;
  title: string;
  /** Número da compra (§9.6), só na parte de quem vendeu. */
  code: string | null;
  amountMinor: number;
  status: 'needs_key' | 'in_progress' | 'paid_by_pix' | 'refunded' | 'settled_by_dispute';
  refusedByBank: boolean;
  requestedAt: string;
  refusedAt: string;
  keyRefusedAt: string | null;
  pixKey: { kind: PixKeyKind; masked: string; receivedAt: string } | null;
  payment: { paidAt: string; transactionCode: string } | null;
  finishedAt: string | null;
}
