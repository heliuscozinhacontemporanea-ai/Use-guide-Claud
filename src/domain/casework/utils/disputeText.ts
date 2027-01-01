import type { Translate } from '../../../shared/i18n/translate';
import { formatBusinessDateTime, formatBusinessDay } from '../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../shared/utils/money';
import type { DisputeDesk } from '../types/casework';
import type { CaseStatus } from './caseText';

/** Situação de uma contestação: o prazo do banco ou o que ele já decidiu. `null` vale a do caso. */
export function disputeStatus(
  dispute: DisputeDesk,
  t: Translate,
  locale: string,
  now: Date = new Date()
): CaseStatus | null {
  const { status, method, defense, accepted, responseDueAt } = dispute;
  if (status === 'deciding') {
    const text = t(`casework.dispute.${method === 'pix' ? 'pixDecided' : 'returnedStatus'}`);
    return { tone: 'warn', text };
  }
  if (status === 'closed' || defense || accepted || !responseDueAt) return null;
  const late = responseDueAt <= now.toISOString();
  const when = formatBusinessDateTime(responseDueAt, locale);
  return { tone: 'danger', text: t(`casework.dispute.${late ? 'sendLate' : 'sendBy'}`, { when }) };
}

/** Quem fica sem o valor, com a prova que existe agora ou com o que já foi decidido (D14, D16). */
export function disputeMoneyText(dispute: DisputeDesk, t: Translate, locale: string): string {
  const { outcome, seller, usedAt } = dispute;
  const text = (key: string, minor: number) =>
    t(`casework.dispute.${key}`, { amount: formatMoneyMinor(minor, locale) });
  const share = seller?.amountMinor ?? 0;
  if (outcome === 'won') return t('casework.dispute.won');
  if (outcome === 'lost_platform_absorbs') return text('platformPaid', dispute.amountMinor);
  if (outcome === 'lost_partner_pays') return text('partnerPaid', share);
  if (usedAt) return text('withProof', dispute.amountMinor);
  return text(seller?.paidOut ? 'withoutProofPaid' : 'withoutProof', share);
}

/** Sem resposta e com o prazo dele aberto, o caso não termina contra o parceiro. */
export function waitsPartner(dispute: DisputeDesk, now: Date = new Date()): boolean {
  return !dispute.partnerRepliedAt && dispute.partnerReplyDueAt > now.toISOString();
}

/** "Pode responder até 9 de jan.", na hora de Brasília. */
export function partnerDeadline(dispute: DisputeDesk, locale: string): string {
  return formatBusinessDay(dispute.partnerReplyDueAt, locale);
}
