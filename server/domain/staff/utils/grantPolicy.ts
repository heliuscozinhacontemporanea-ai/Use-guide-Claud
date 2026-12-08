import { STAFF_ROLES, rolesConflict, type StaffRoleId } from '../types/staffRoles';
import type { StaffGroup, StaffMember } from '../types/staffTypes';
import { isStaffMemberReady, memberHoldsRole, staffPermissionsOf } from './staffAccess';

const DAY_MS = 86_400_000;

/** Prazo para aprovar uma proposta de papel (regra 8): vencido, a proposta volta para quem propôs. */
export const GRANT_APPROVAL_HOURS = 24;

/** O Administrador de acesso e o Responsável cuidam de todos os grupos; o líder, dos próprios. */
export function managesAllGroups(member: StaffMember, now: Date): boolean {
  return memberHoldsRole(member, 'accessAdmin', now);
}

export function canManageGroup(member: StaffMember, group: StaffGroup, now: Date): boolean {
  if (managesAllGroups(member, now)) return true;
  return group.ownerUid === member.uid && staffPermissionsOf(member, now).has('group.manage');
}

/** Pode pôr alguém no papel do grupo (proposta seção 4.3, coluna "Concede"). */
export function canProposeForGroup(member: StaffMember, group: StaffGroup, now: Date): boolean {
  switch (STAFF_ROLES[group.roleId].proposer) {
    case 'groupOwner':
      return canManageGroup(member, group, now);
    case 'accessAdmin':
      return memberHoldsRole(member, 'accessAdmin', now);
    case 'owner':
      return member.isOwner && isStaffMemberReady(member, now);
  }
}

/** Pode aprovar o papel (coluna "aprova"); `null` quando o papel não pede segunda aprovação. */
export function canApproveRole(member: StaffMember, roleId: StaffRoleId, now: Date): boolean {
  const approver = STAFF_ROLES[roleId].approver;
  if (approver === null) return false;
  if (approver === 'owner') return member.isOwner && isStaffMemberReady(member, now);
  return memberHoldsRole(member, 'accessAdmin', now);
}

/**
 * Primeiro papel da pessoa que não pode ser acumulado com `roleId` (separação de funções, §7.11). Conta
 * as concessões dentro da validade, com ou sem treinamento, e as propostas abertas.
 */
export function conflictingRole(
  member: StaffMember,
  roleId: StaffRoleId,
  now: Date,
  pendingRoleIds: readonly StaffRoleId[] = []
): StaffRoleId | null {
  const current = member.grants.filter((grant) => Date.parse(grant.expiresAt) > now.getTime());
  const held = [...current.map((grant) => grant.roleId), ...pendingRoleIds];
  return held.find((other) => rolesConflict(roleId, other)) ?? null;
}

/** A concessão vence no menor prazo entre o do grupo e o do papel. */
export function grantExpiresAt(from: Date, group: StaffGroup): string {
  const days = Math.min(group.validityDays, STAFF_ROLES[group.roleId].validityDays);
  return new Date(from.getTime() + days * DAY_MS).toISOString();
}

export function approvalDeadline(from: Date): string {
  return new Date(from.getTime() + GRANT_APPROVAL_HOURS * 3_600_000).toISOString();
}
