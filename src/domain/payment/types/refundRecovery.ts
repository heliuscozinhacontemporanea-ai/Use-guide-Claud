export const PIX_KEY_KINDS = ['email', 'phone', 'random'] as const;
export type PixKeyKind = (typeof PIX_KEY_KINDS)[number];

/** Reembolso que não chegou, como o comprador vê (D56): espelha a resposta de `/api/refund-recoveries`. */
export interface BuyerRefundRecovery {
  id: string;
  sourceKind: 'ticket' | 'booking' | 'late_payment' | 'claim';
  referenceType: string;
  referenceId: string;
  title: string;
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
