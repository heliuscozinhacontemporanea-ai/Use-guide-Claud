import { StaffError } from '../errors/staffError';
import { STAFF_ROLE_IDS, STAFF_ROLES, type StaffRoleId } from '../types/staffRoles';
import type { StaffGroup, StaffMember } from '../types/staffTypes';
import { staffPermissionsOf } from './staffAccess';
import { isGrantCurrent } from './staffReview';

/** Quem passa a cuidar de cada grupo: id do grupo → uid escolhido (D46). */
export type GroupOwnerChoices = Readonly<Record<string, string>>;

/** Grupo que mudou de dono junto do desligamento ou do fim do papel. */
export interface GroupHandedOver {
  groupId: string;
  ownerUid: string;
}

/** Teto de grupos de uma pessoa numa troca; a equipe da fase 0 fica muito abaixo. */
export const GROUP_HANDOVER_MAX = 100;

/** O papel deixa cuidar de grupos (líderes e Administrador de acesso). */
export function roleOwnsGroups(roleId: StaffRoleId): boolean {
  return STAFF_ROLES[roleId].permissions.includes('group.manage');
}

export const GROUP_OWNER_ROLE_IDS: readonly StaffRoleId[] = STAFF_ROLE_IDS.filter(roleOwnsGroups);

/** Pode cuidar de grupo agora: ativa, primeiro acesso em dia e um papel que permite (ou o Responsável). */
export function canOwnGroups(member: StaffMember, now: Date): boolean {
  return staffPermissionsOf(member, now).has('group.manage');
}

/**
 * Tirar esta concessão ativa faz a pessoa deixar de poder cuidar de grupos: o papel permite e a pessoa não
 * tem outro que permita e ainda valha (D46 regra 5). O treinamento vencido não conta, porque a pessoa
 * refaz e volta a cuidar.
 */
export function endsGroupOwnership(
  member: StaffMember,
  grant: { grantId: string; roleId: StaffRoleId },
  now: Date
): boolean {
  if (member.isOwner || !roleOwnsGroups(grant.roleId)) return false;
  return !member.grants.some(
    (other) =>
      other.grantId !== grant.grantId && roleOwnsGroups(other.roleId) && isGrantCurrent(other, now)
  );
}

/**
 * Confere as escolhas contra os grupos que a pessoa cuida agora e devolve os grupos com o dono novo.
 * Grupo a mais ou a menos é `OWNED_GROUPS_CHANGED` (a lista mudou enquanto se escolhia); dono que não pode
 * cuidar é `GROUP_OWNER_INVALID`. Sem troca necessária, as escolhas precisam vir vazias.
 */
export function handOverGroups(input: {
  owned: readonly StaffGroup[];
  choices: GroupOwnerChoices;
  candidates: readonly StaffMember[];
  fromUid: string;
  needed: boolean;
  now: Date;
}): StaffGroup[] {
  const groups = input.needed ? input.owned : [];
  const chosen = Object.keys(input.choices);
  const sameGroups =
    chosen.length === groups.length && groups.every((group) => group.id in input.choices);
  if (!sameGroups) {
    throw new StaffError('OWNED_GROUPS_CHANGED', 'Os grupos da pessoa mudaram. Escolha de novo.');
  }
  const at = input.now.toISOString();
  return groups.map((group) => {
    const ownerUid = input.choices[group.id] ?? '';
    const owner = input.candidates.find((member) => member.uid === ownerUid);
    const valid =
      owner !== undefined &&
      ownerUid !== input.fromUid &&
      owner.orgId === group.orgId &&
      canOwnGroups(owner, input.now);
    if (!valid) {
      throw new StaffError(
        'GROUP_OWNER_INVALID',
        'O dono do grupo precisa ser líder ou cuidar do acesso.'
      );
    }
    return { ...group, ownerUid, updatedAt: at };
  });
}
