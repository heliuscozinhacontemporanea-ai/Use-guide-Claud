import type { AuditAreaCode } from '../types/staffAuditAreas';
import {
  BASE_STAFF_PERMISSIONS,
  STAFF_PERMISSIONS,
  type StaffPermission,
} from '../types/staffPermissions';
import { STAFF_ROLE_IDS, STAFF_ROLES, type StaffRoleId } from '../types/staffRoles';
import {
  type EffectiveGrant,
  STAFF_ONBOARDING_VERSIONS,
  STAFF_TRAINING_VALIDITY_DAYS,
  type StaffCompletion,
  type StaffMember,
} from '../types/staffTypes';
import { isGrantCurrent } from './staffReview';

const DAY_MS = 86_400_000;

/** Feito na versão vigente e, se tiver validade, dentro dela. */
export function isCompletionCurrent(
  completion: StaffCompletion | null | undefined,
  version: number,
  now: Date,
  validityDays?: number
): boolean {
  if (!completion || completion.version !== version) return false;
  if (validityDays === undefined) return true;
  return now.getTime() - Date.parse(completion.at) < validityDays * DAY_MS;
}

/** O que está em dia no primeiro acesso (EN4): termo, LGPD, contas e o treinamento de cada papel. */
export interface StaffOnboardingStatus {
  confidentiality: boolean;
  lgpdTraining: boolean;
  declarations: boolean;
  roleTrainings: Partial<Record<StaffRoleId, boolean>>;
}

export function onboardingStatusOf(member: StaffMember, now: Date): StaffOnboardingStatus {
  const { onboarding } = member;
  const roleIds = [...new Set(member.grants.map((grant) => grant.roleId))];
  return {
    confidentiality: isCompletionCurrent(
      onboarding.confidentiality,
      STAFF_ONBOARDING_VERSIONS.confidentiality,
      now
    ),
    lgpdTraining: isCompletionCurrent(
      onboarding.lgpdTraining,
      STAFF_ONBOARDING_VERSIONS.lgpdTraining,
      now,
      STAFF_TRAINING_VALIDITY_DAYS
    ),
    declarations: onboarding.declarationsAt !== null,
    roleTrainings: Object.fromEntries(
      roleIds.map((roleId) => [roleId, isRoleTrainingCurrent(member, roleId, now)])
    ),
  };
}

/** Termo, LGPD e declaração em dia (EN4). O treinamento de cada papel vale para o papel. */
export function isFirstAccessComplete(member: StaffMember, now: Date): boolean {
  const status = onboardingStatusOf(member, now);
  return status.confidentiality && status.lgpdTraining && status.declarations;
}

export function isRoleTrainingCurrent(
  member: StaffMember,
  roleId: StaffRoleId,
  now: Date
): boolean {
  return isCompletionCurrent(
    member.onboarding.roleTrainings[roleId],
    STAFF_ONBOARDING_VERSIONS.roleTraining,
    now,
    STAFF_TRAINING_VALIDITY_DAYS
  );
}

/**
 * Concessões que valem agora: sem passar do fim do temporário, sem perder a revisão trimestral (D45) e
 * com o treinamento do papel em dia.
 */
export function effectiveGrants(member: StaffMember, now: Date): EffectiveGrant[] {
  return member.grants.filter(
    (grant) => isGrantCurrent(grant, now) && isRoleTrainingCurrent(member, grant.roleId, now)
  );
}

/** Pode usar o console: ativa e com o primeiro acesso em dia. */
export function isStaffMemberReady(member: StaffMember, now: Date): boolean {
  return member.status === 'active' && isFirstAccessComplete(member, now);
}

/**
 * Permissões somadas dos papéis efetivos, mais as de toda pessoa ativa. O Responsável tem todas, e
 * a claim e o documento precisam concordar (quem chama confere a claim).
 */
export function staffPermissionsOf(member: StaffMember, now: Date): Set<StaffPermission> {
  if (!isStaffMemberReady(member, now)) return new Set();
  if (member.isOwner) return new Set(STAFF_PERMISSIONS);
  const permissions = new Set<StaffPermission>(BASE_STAFF_PERMISSIONS);
  for (const grant of effectiveGrants(member, now)) {
    for (const permission of STAFF_ROLES[grant.roleId].permissions) permissions.add(permission);
  }
  return permissions;
}

/** Papéis que valem agora; o Responsável conta como dono de todos, como em `memberHoldsRole`. */
export function staffRoleIdsOf(member: StaffMember, now: Date): StaffRoleId[] {
  if (!isStaffMemberReady(member, now)) return [];
  if (member.isOwner) return [...STAFF_ROLE_IDS];
  return [...new Set(effectiveGrants(member, now).map((grant) => grant.roleId))];
}

/** Tem o papel agora. O Responsável conta como dono de todos os papéis (D44, fase 0). */
export function memberHoldsRole(member: StaffMember, roleId: StaffRoleId, now: Date): boolean {
  if (!isStaffMemberReady(member, now)) return false;
  return member.isOwner || effectiveGrants(member, now).some((grant) => grant.roleId === roleId);
}

/** Áreas da Auditoria que a pessoa lê com `audit.read.area`. */
export function auditAreasOf(member: StaffMember, now: Date): AuditAreaCode[] {
  const areas = new Set<AuditAreaCode>();
  for (const grant of effectiveGrants(member, now)) {
    for (const area of STAFF_ROLES[grant.roleId].auditAreas) areas.add(area);
  }
  return [...areas];
}
