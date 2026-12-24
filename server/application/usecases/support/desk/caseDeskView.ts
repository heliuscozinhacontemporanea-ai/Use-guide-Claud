import {
  type CaseDetail,
  type CaseQueue,
  caseForwardQueues,
  movesByStep,
  type ReadyReply,
  readyRepliesOf,
  type SupportCase,
} from '../../../../domain/casework';
import { getStaffMemberNamesUseCase, type StaffActor } from '../../../../domain/staff';
import { getUserProfilesBatchUseCase, type UserProfileDto } from '../../../../domain/users';
import { findSupportPurchase, type SupportPurchase } from '../supportPurchase';
import { caseAgentOf, forwardQueuesOf } from './caseAccess';
import { type DisputeDeskView, toDisputeDeskView } from './dispute/disputeDeskView';
import {
  type OutsideRefundDeskView,
  toOutsideRefundDeskView,
} from './paymentCheck/paymentCheckDeskView';
import {
  type RefundRecoveryDeskView,
  toRefundRecoveryDeskView,
} from './refundRecovery/refundRecoveryDeskView';

/** Conta citada no console: o @ e o nome curto, nunca o e-mail nem o telefone. */
export interface DeskPerson {
  uid: string;
  username: string | null;
  shortName: string | null;
}

/** O que o atendimento mostra e usa da compra, sem abrir a ficha dela. */
export interface CasePurchase {
  totalMinor: number;
  /** Quem comprou: não é quem abriu, na falha registrada pela equipe e no caso de quem recebeu o ingresso. */
  buyer: DeskPerson | null;
  /** Ingressos que estão com outra conta: os que podem ter a devolução pedida. */
  transferred: { position: number; owner: DeskPerson | null }[];
}

export interface CaseDeskView extends CaseDetail {
  /** `null`: a compra não existe mais (dados de teste recriados). */
  purchase: CasePurchase | null;
  requester: DeskPerson | null;
  receiver: DeskPerson | null;
  /** Nome de quem da equipe aparece no histórico, por uid. */
  staffNames: Record<string, string>;
  readyReplies: ReadyReply[];
  /** Está com quem abriu: é o que libera as ações. */
  mine: boolean;
  /** Está na fila de quem abriu e pode ser assumido. */
  canClaim: boolean;
  forwardTo: CaseQueue[];
  /** Só no caso de reembolso recusado (D56). */
  refundRecovery: RefundRecoveryDeskView | null;
  /** Só no caso de compra contestada no banco (D56). */
  dispute: DisputeDeskView | null;
  /** Só no caso de reembolso feito fora do app (D56). */
  outsideRefund: OutsideRefundDeskView | null;
}

/** "Ana Souza" → "Ana S.": basta para a equipe reconhecer a pessoa (§7.6). */
export function shortNameOf(name: string | null | undefined): string | null {
  const [first, ...rest] = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!first) return null;
  const last = rest[rest.length - 1];
  return last ? `${first} ${last.charAt(0).toLocaleUpperCase('pt-BR')}.` : first;
}

export function toDeskPerson(
  uid: string | null | undefined,
  profiles: Record<string, UserProfileDto>
): DeskPerson | null {
  if (!uid) return null;
  const profile = profiles[uid];
  return {
    uid,
    username: profile?.username ?? null,
    shortName: profile ? shortNameOf(`${profile.firstName} ${profile.lastName}`) : null,
  };
}

export async function toCaseDeskView(actor: StaffActor, detail: CaseDetail): Promise<CaseDeskView> {
  const { supportCase, events } = detail;
  const receiverUid = supportCase.returnRequest?.receiverUid || null;
  const staffUids = [
    ...events.flatMap((event) => event.staffUid ?? []),
    ...(supportCase.assigneeUid ? [supportCase.assigneeUid] : []),
  ];
  const purchase = await findSupportPurchase(supportCase.subject.type, supportCase.subject.id);
  const transferred = transferredTickets(purchase);
  const mine = supportCase.assigneeUid === actor.member.uid;
  const [profiles, names, refundRecovery, dispute, outsideRefund] = await Promise.all([
    getUserProfilesBatchUseCase(
      [
        supportCase.requesterUid,
        receiverUid,
        purchase?.buyerUid,
        ...transferred.map((ticket) => ticket.ownerUserId),
      ].filter((uid): uid is string => !!uid)
    ),
    getStaffMemberNamesUseCase(staffUids),
    toRefundRecoveryDeskView(supportCase, mine),
    toDisputeDeskView(actor, supportCase, purchase),
    toOutsideRefundDeskView(actor, supportCase, purchase),
  ]);
  return {
    ...detail,
    purchase: purchase && {
      totalMinor: purchase.totalMinor,
      buyer: toDeskPerson(purchase.buyerUid, profiles),
      transferred: transferred.map(({ position, ownerUserId }) => ({
        position,
        owner: toDeskPerson(ownerUserId, profiles),
      })),
    },
    requester: toDeskPerson(supportCase.requesterUid, profiles),
    receiver: toDeskPerson(receiverUid, profiles),
    staffNames: Object.fromEntries(
      [...names].flatMap(([uid, name]) => (name ? [[uid, name]] : []))
    ),
    readyReplies: readyRepliesOf(supportCase),
    mine,
    canClaim:
      supportCase.state === 'queued' && caseAgentOf(actor).queues.includes(supportCase.queue),
    forwardTo: forwardTargets(actor, supportCase),
    refundRecovery,
    dispute,
    outsideRefund,
  };
}

function transferredTickets(purchase: SupportPurchase | null) {
  if (purchase?.type !== 'ticket_order') return [];
  return purchase.tickets.filter(
    (ticket) => ticket.status === 'issued' && ticket.ownerUserId !== purchase.buyerUid
  );
}

function forwardTargets(actor: StaffActor, supportCase: SupportCase): CaseQueue[] {
  if (supportCase.assigneeUid !== actor.member.uid || supportCase.state === 'resolved') return [];
  if (movesByStep(supportCase)) return [];
  const work = caseAgentOf(actor).queues;
  if (!work.includes(supportCase.queue)) return [];
  const targets = new Set([...forwardQueuesOf(actor), ...caseForwardQueues(supportCase)]);
  targets.delete(supportCase.queue);
  return [...targets];
}
