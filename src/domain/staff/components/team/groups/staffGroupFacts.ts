import type { Translate } from '../../../../../shared/i18n/translate';
import type {
  StaffGrantView,
  StaffGroupView,
  StaffMemberView,
  StaffOwnerGapView,
} from '../../../types/staffConsole';
import { formatStaffShortDate } from '../../../utils/staffDates';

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

/** Os grupos sem quem cuida primeiro, na ordem em que vieram (EQ4; D46). */
export function groupsNoOwnerFirst(groups: readonly StaffGroupView[]): StaffGroupView[] {
  return [
    ...groups.filter((group) => group.ownerGap),
    ...groups.filter((group) => !group.ownerGap),
  ];
}

/** Quantos grupos estão sem quem cuida (Início, Equipe; D46). */
export function groupsWithoutOwner(groups: readonly StaffGroupView[] | null): number {
  return groups?.filter((group) => group.ownerGap).length ?? 0;
}

const DATED: ReadonlySet<StaffOwnerGapView['cause']> = new Set([
  'temporaryEnded',
  'notReviewed',
  'roleEnded',
]);

/**
 * Por que ninguém cuida do grupo, numa frase (EQ5; D46 regra 6): "O acesso temporário de Tiago B. como
 * Líder de atendimento terminou em 14 de jun., e ninguém cuida deste grupo." Sem o papel ou a data que a
 * frase pede, diz só que a pessoa não pode mais cuidar.
 */
export function ownerGapText(
  gap: StaffOwnerGapView,
  name: string,
  t: Translate,
  locale: string
): string {
  const role = gap.roleId ? t(`roleNames.${gap.roleId}`) : null;
  const date = gap.at ? formatStaffShortDate(gap.at, locale) : null;
  const complete =
    (!DATED.has(gap.cause) || (role !== null && date !== null)) &&
    (gap.cause !== 'roleTraining' || role !== null);
  return t(`group.gap.${complete ? gap.cause : 'other'}`, { name, role, date });
}
