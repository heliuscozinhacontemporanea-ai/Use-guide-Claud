import type { StaffGrant, StaffGroup, StaffMember } from '../types/staffTypes';

/** Pessoa que acabou de aceitar o convite: ainda no primeiro acesso, sem nada feito. */
export function newStaffMember(input: {
  uid: string;
  orgId: string;
  displayName: string;
  workEmail: string;
  invitedBy: string | null;
  createdAt: string;
}): StaffMember {
  return {
    ...input,
    isOwner: false,
    status: 'onboarding',
    onboarding: {
      confidentiality: null,
      lgpdTraining: null,
      roleTrainings: {},
      declarationsAt: null,
    },
    declaredAccountUids: [],
    grants: [],
    activatedAt: null,
    offboardedAt: null,
  };
}

/** Copia a concessão ativa no documento da pessoa, trocando a anterior do mesmo grupo. */
export function withEffectiveGrant(
  member: StaffMember,
  grant: StaffGrant,
  group: StaffGroup
): StaffMember {
  if (grant.status !== 'active' || !grant.decidedAt) return member;
  const others = member.grants.filter((current) => current.groupId !== grant.groupId);
  return {
    ...member,
    grants: [
      ...others,
      {
        grantId: grant.id,
        roleId: grant.roleId,
        groupId: grant.groupId,
        scope: group.scope,
        since: grant.decidedAt,
        endsAt: grant.endsAt,
        reviewedAt: grant.reviewedAt,
      },
    ],
  };
}

/** Leva a data da revisão para a cópia da concessão no documento da pessoa. */
export function withReviewedGrant(member: StaffMember, grant: StaffGrant): StaffMember {
  return {
    ...member,
    grants: member.grants.map((current) =>
      current.grantId === grant.id ? { ...current, reviewedAt: grant.reviewedAt } : current
    ),
  };
}

export function withoutGrant(member: StaffMember, grantId: string): StaffMember {
  return { ...member, grants: member.grants.filter((grant) => grant.grantId !== grantId) };
}

/** E-mail de trabalho sem espaços e em minúsculas, para comparar e buscar. */
export function normalizeWorkEmail(value: string): string {
  return value.trim().toLowerCase();
}
