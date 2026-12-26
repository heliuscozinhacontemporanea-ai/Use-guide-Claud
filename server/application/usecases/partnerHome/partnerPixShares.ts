import {
  listMyRefundRecoveriesUseCase,
  type MyRefundRecoveryView,
  type PayoutEntryView,
} from '../../../domain/payment';
import type { PartnerSaleRef } from './partnerHomeTypes';

/** Venda cuja parte do parceiro vai por Pix, porque o Stripe não a repassa mais (D57). */
export type PartnerPixShare = PartnerSaleRef &
  Pick<MyRefundRecoveryView, 'title' | 'amountMinor' | 'status'>;

export const isSameSale = (a: PartnerSaleRef, b: PartnerSaleRef) =>
  a.referenceType === b.referenceType && a.referenceId === b.referenceId;

/** Só lê quando algum repasse espera um reembolso: a venda paga por Pix fica com essa mesma retenção. */
export async function loadPartnerPixShares(
  ownerUid: string,
  open: ReadonlyArray<Pick<PayoutEntryView, 'holdReasons'>>
): Promise<PartnerPixShare[]> {
  if (!open.some((entry) => entry.holdReasons.includes('refund'))) return [];
  const recoveries = await listMyRefundRecoveriesUseCase(ownerUid);
  return recoveries.filter((recovery) => recovery.sourceKind === 'partner_share');
}
