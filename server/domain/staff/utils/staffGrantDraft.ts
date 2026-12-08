import { STAFF_ROLES } from '../types/staffRoles';
import type { StaffApprovalMode, StaffGrant, StaffGroup } from '../types/staffTypes';
import { approvalDeadline, grantExpiresAt } from './grantPolicy';

/**
 * Proposta de concessão: papel sem segunda aprovação vale na hora (camada 1); os outros ficam
 * pendentes por 24 h para quem aprova o papel (regra 8).
 */
export function draftGrant(input: {
  id: string;
  uid: string;
  group: StaffGroup;
  proposedBy: string;
  reason: string;
  now: Date;
}): StaffGrant {
  const { id, uid, group, proposedBy, reason, now } = input;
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
    expiresAt: immediate ? grantExpiresAt(now, group) : null,
    endedBy: null,
    endedAt: null,
  };
}

export function approvedGrant(
  grant: StaffGrant,
  group: StaffGroup,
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
    expiresAt: grantExpiresAt(now, group),
  };
}

export function rejectedGrant(grant: StaffGrant, decidedBy: string, now: Date): StaffGrant {
  return { ...grant, status: 'rejected', decidedBy, decidedAt: now.toISOString() };
}

export function endedGrant(grant: StaffGrant, endedBy: string, now: Date): StaffGrant {
  return { ...grant, status: 'revoked', endedBy, endedAt: now.toISOString() };
}

/** Situação que a tela mostra: ativa vencida aparece vencida, proposta sem resposta no prazo também. */
export function grantStatusAt(grant: StaffGrant, now: Date): StaffGrant['status'] {
  const time = now.getTime();
  if (grant.status === 'active' && grant.expiresAt && Date.parse(grant.expiresAt) <= time) {
    return 'expired';
  }
  if (
    grant.status === 'pending' &&
    grant.approvalDeadline &&
    Date.parse(grant.approvalDeadline) <= time
  ) {
    return 'expired';
  }
  return grant.status;
}
