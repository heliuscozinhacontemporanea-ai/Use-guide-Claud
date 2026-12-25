import type { Translate } from '../../../shared/i18n/translate';
import { formatBusinessDateTime, formatBusinessDay } from '../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { placeTimeSuffix } from '../../../shared/utils/placeTime';
import type { SaleRef, SellerDispute } from '../types/paymentDispute';
import type { PayoutEntryView } from '../types/receivables';

type AnySale = { referenceType: string; referenceId: string };

export const isSameSale = (a: AnySale, b: AnySale) =>
  a.referenceType === b.referenceType && a.referenceId === b.referenceId;

/** A venda do extrato que tem uma contestação para ver: à espera da decisão ou perdida. */
export function disputedSaleOf(entry: PayoutEntryView): SaleRef | null {
  const { referenceType, referenceId } = entry;
  if (referenceType !== 'ticket_order' && referenceType !== 'booking') return null;
  const disputed = entry.holdReasons.includes('dispute') || entry.canceledReason === 'dispute_lost';
  return disputed ? { referenceType, referenceId } : null;
}

/** Motivos do Stripe com frase própria; os outros dizem só que a compra foi contestada. */
const REASONS: ReadonlySet<string> = new Set([
  'fraudulent',
  'duplicate',
  'product_not_received',
  'product_unacceptable',
  'credit_not_processed',
]);

export type SaleDisputeCard = 'open' | 'deciding' | 'won' | 'covered' | 'lost';

const CLOSED: Record<NonNullable<SellerDispute['outcome']>, SaleDisputeCard> = {
  won: 'won',
  lost_platform_absorbs: 'covered',
  lost_partner_pays: 'lost',
};

export function saleDisputeCard({ status, outcome }: SellerDispute): SaleDisputeCard {
  return status === 'closed' && outcome ? CLOSED[outcome] : status === 'open' ? 'open' : 'deciding';
}

/** O que aconteceu e o que muda no repasse, em frases inteiras (tela t2). */
export function saleDisputeLines(dispute: SellerDispute, t: Translate, locale: string): string[] {
  const { payoutMinor, paidOut, reason, usedAt } = dispute;
  const text = (key: string, minor = payoutMinor) =>
    t(`disputes.sale.${key}`, { amount: formatMoneyMinor(minor, locale) });
  const card = saleDisputeCard(dispute);
  if (card === 'open') {
    return [
      t(`disputes.sale.reason.${REASONS.has(reason) ? reason : 'general'}`),
      text(paidOut ? 'payoutDone' : 'payoutWaits'),
    ];
  }
  if (card === 'deciding') {
    const next = usedAt ? [] : [text(paidOut ? 'decidingPaid' : 'decidingWaits')];
    return [text('returned', dispute.amountMinor), ...next];
  }
  if (card === 'won') return [t('disputes.sale.wonText')];
  if (card === 'covered') return [text('coveredText')];
  return [text(paidOut ? 'lostDebt' : 'lostPayout')];
}

export interface SaleDisputeProof {
  question: string;
  answer: string;
  detail: string;
}

/** "A entrada foi registrada?": a prova que decide quem fica sem o valor (D14, D16). */
export function saleDisputeProof(
  dispute: SellerDispute,
  t: Translate,
  locale: string
): SaleDisputeProof {
  const { usedAt, referenceType, status, paidOut, timeZone } = dispute;
  const place = { timeZone: timeZone ?? undefined };
  const question = t(`disputes.sale.proof.${referenceType === 'booking' ? 'used' : 'entered'}`);
  if (usedAt) {
    const date = `${formatBusinessDateTime(usedAt, locale, place.timeZone)}${placeTimeSuffix(t, place, usedAt)}`;
    const answer = t('disputes.sale.proof.yes', { date });
    return { question, answer, detail: t('disputes.sale.proof.yesDetail') };
  }
  const detail = status === 'deciding' ? 'noDeciding' : paidOut ? 'noDebt' : 'noPayout';
  return {
    question,
    answer: t('disputes.sale.proof.no'),
    detail: t(`disputes.sale.proof.${detail}`),
  };
}

/** Até quando o parceiro pode ajudar, e quem cuida da defesa. */
export function saleDisputeDeadline(
  dispute: SellerDispute,
  t: Translate,
  locale: string,
  now: Date = new Date()
): { text: string; open: boolean } {
  const open = dispute.replyDueAt > now.toISOString();
  const step =
    dispute.status === 'open' ? 'defense' : dispute.method === 'pix' ? 'pixDecided' : 'decided';
  return {
    open,
    text: t(`disputes.sale.deadline.${open ? step : `${step}Over`}`, {
      date: formatBusinessDay(dispute.replyDueAt, locale),
    }),
  };
}
