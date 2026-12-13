import { STAFF_ROLES } from '../types/staffRoles';
import type { StaffApprovalMode, StaffGrant, StaffGroup } from '../types/staffTypes';
import { approvalDeadline } from './grantPolicy';
import { isGrantCurrent } from './staffReview';

/**
 * Proposta de concessão: papel sem segunda aprovação vale na hora (camada 1); os outros ficam
 * pendentes por 24 h para quem aprova o papel (regra 8). `endsAt` é o fim do acesso temporário.
 */
export function draftGrant(input: {
  id: string;
  uid: string;
  group: StaffGroup;
  proposedBy: string;
  reason: string;
  endsAt: string | null;
  replacesGrantId?: string | null;
  now: Date;
}): StaffGrant {
  const { id, uid, group, proposedBy, reason, endsAt, now } = input;
  const at = now.toISOString();
  const immediate = STAFF_ROLES[group.roleId].approver === null;
  return {
    id,
    uid,
    groupId: group.id,
    roleId: group.roleId,
    status: immediate ? 'active' : 'pending',
    proposedBy,
    proposedAt: at,
    reason,
    decidedBy: immediate ? proposedBy : null,
    decidedAt: immediate ? at : null,
    approvalMode: immediate ? 'none' : null,
    approvalDeadline: immediate ? null : approvalDeadline(now),
    endsAt,
    reviewedAt: null,
    reviewedBy: null,
    replacesGrantId: input.replacesGrantId ?? null,
    endedBy: null,
    endedAt: null,
  };
}

export function approvedGrant(
  grant: StaffGrant,
  decidedBy: string,
  mode: StaffApprovalMode,
  now: Date
): StaffGrant {
  return {
    ...grant,
    status: 'active',
    decidedBy,
    decidedAt: now.toISOString(),
    approvalMode: mode,
  };
}

export function rejectedGrant(grant: StaffGrant, decidedBy: string, now: Date): StaffGrant {
  return { ...grant, status: 'rejected', decidedBy, decidedAt: now.toISOString() };
}

export function endedGrant(grant: StaffGrant, endedBy: string, now: Date): StaffGrant {
  return { ...grant, status: 'revoked', endedBy, endedAt: now.toISOString() };
}

/** Mantida na revisão trimestral (D45). */
export function keptGrant(grant: StaffGrant, reviewedBy: string, now: Date): StaffGrant {
  return { ...grant, reviewedAt: now.toISOString(), reviewedBy };
}

/** Terminou sozinha no fim da revisão em que ninguém a manteve (D45). */
export function lapsedGrant(grant: StaffGrant, at: string): StaffGrant {
  return { ...grant, status: 'expired', endedBy: null, endedAt: at };
}

/** O que a revisão olha numa concessão gravada: vale desde a decisão. */
export function reviewableOf(grant: StaffGrant) {
  return {
    since: grant.decidedAt ?? grant.proposedAt,
    endsAt: grant.endsAt,
    reviewedAt: grant.reviewedAt,
  };
}

/**
 * Situação que a tela mostra: a ativa que passou do fim do temporário ou perdeu a revisão aparece
 * vencida; a proposta sem resposta no prazo, ou cujo fim já passou, também.
 */
export function grantStatusAt(grant: StaffGrant, now: Date): StaffGrant['status'] {
  const time = now.getTime();
  if (grant.status === 'active' && !isGrantCurrent(reviewableOf(grant), now)) return 'expired';
  if (grant.status !== 'pending') return grant.status;
  const deadlinePassed = grant.approvalDeadline && Date.parse(grant.approvalDeadline) <= time;
  const endPassed = grant.endsAt && Date.parse(grant.endsAt) < time;
  return deadlinePassed || endPassed ? 'expired' : 'pending';
}
