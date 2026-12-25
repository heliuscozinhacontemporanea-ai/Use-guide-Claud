import type { BuyerDisputeView, PaymentDispute, SellerDisputeView } from '../types/paymentDispute';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Sem defesa possível (Pix), o parceiro tem 5 dias para mostrar a prova (D56, tela k5). */
export const PARTNER_REPLY_DAYS = 5;
/** No cartão, o parceiro responde até a véspera do prazo do banco: a equipe ainda precisa enviar. */
const BANK_MARGIN_MS = DAY_MS;

export function partnerReplyDueAt(openedAt: string, responseDueAt: string | null): string {
  const opened = Date.parse(openedAt);
  if (!responseDueAt) return new Date(opened + PARTNER_REPLY_DAYS * DAY_MS).toISOString();
  // Prazo muito curto do banco: nunca menos de um dia para o parceiro.
  const beforeBank = Date.parse(responseDueAt) - BANK_MARGIN_MS;
  return new Date(Math.max(beforeBank, opened + DAY_MS)).toISOString();
}

export function toBuyerDisputeView(dispute: PaymentDispute): BuyerDisputeView {
  const { bankDecision } = dispute;
  return {
    referenceType: dispute.referenceType,
    referenceId: dispute.referenceId,
    method: dispute.method,
    amountMinor: dispute.amountMinor,
    status: bankDecision ? (bankDecision.result === 'lost' ? 'returned' : 'kept') : 'open',
    openedAt: dispute.openedAt,
    decidedAt: bankDecision?.at ?? null,
  };
}

export function toSellerDisputeView(dispute: PaymentDispute): SellerDisputeView {
  const { bankDecision } = dispute;
  return {
    referenceType: dispute.referenceType,
    referenceId: dispute.referenceId,
    title: dispute.title,
    code: dispute.code,
    units: dispute.units,
    timeZone: dispute.timeZone,
    reason: dispute.reason,
    method: dispute.method,
    amountMinor: dispute.amountMinor,
    status: dispute.status,
    outcome: dispute.outcome,
    usedAt: dispute.usedAt,
    openedAt: dispute.openedAt,
    replyDueAt: dispute.partnerReplyDueAt,
    payoutMinor: dispute.seller?.amountMinor ?? 0,
    paidOut: dispute.seller?.paidOut ?? false,
    returnedAt: bankDecision?.result === 'lost' ? bankDecision.at : null,
    closedAt: dispute.closedAt,
    caseId: dispute.caseId,
  };
}
