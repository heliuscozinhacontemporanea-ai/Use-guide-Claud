import type { Translate } from '../../../../../shared/i18n/translate';
import type { StaffGrantView, StaffGroupView, StaffMemberView } from '../../../types/staffConsole';

/** Quem está no grupo: tem papel nele. */
export function groupMembers(
  group: StaffGroupView,
  members: readonly StaffMemberView[]
): StaffMemberView[] {
  return members.filter((member) => member.grants.some((grant) => grant.groupId === group.id));
}

/** Propostas abertas para o grupo ("1 aguardando"). */
export function groupWaiting(group: StaffGroupView, pending: readonly StaffGrantView[]): number {
  return pending.filter((grant) => grant.groupId === group.id).length;
}

/** Papel de quem cuida do grupo: o Responsável, ou o primeiro papel dele. */
export function ownerRoleName(owner: StaffMemberView | undefined, t: Translate): string | null {
  if (!owner) return null;
  if (owner.isOwner) return t('ownerRole');
  const first = owner.grants[0];
  return first ? t(`roleNames.${first.roleId}`) : null;
}
