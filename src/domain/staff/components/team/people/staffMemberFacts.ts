import type { Translate } from '../../../../../shared/i18n/translate';
import {
  STAFF_TRAINING_VALIDITY_DAYS,
  type StaffGrantView,
  type StaffMemberStatus,
  type StaffMemberView,
} from '../../../types/staffConsole';
import {
  isInReviewCycle,
  isReviewedIn,
  openReviewCycle,
  reviewCycleFor,
} from '../../../utils/staffReviewCycle';

const DAY_MS = 86_400_000;

/** Ativa em verde, primeiro acesso em âmbar; desligada sem cor. */
export function memberStatusTone(status: StaffMemberStatus): 'success' | 'warn' | undefined {
  if (status === 'active') return 'success';
  return status === 'onboarding' ? 'warn' : undefined;
}

/** "Atendimento 1 · Atendimento 2 aguardando" (EQ2): papéis ativos e propostas abertas. */
export function memberRolesLine(
  member: StaffMemberView,
  pending: readonly StaffGrantView[],
  t: Translate
): string {
  if (member.isOwner) return t('ownerRole');
  const roles = [...new Set(member.grants.map((grant) => t(`roleNames.${grant.roleId}`)))];
  const waiting = pending
    .filter((grant) => grant.uid === member.uid)
    .map((grant) => t('people.pendingRole', { role: t(`roleNames.${grant.roleId}`) }));
  const parts = [...roles, ...waiting];
  return parts.length > 0 ? parts.join(t('common.listSeparator')) : t('account.rolesNone');
}

/** Desde quando está na equipe: o fim do primeiro acesso ou, antes disso, o convite aceito. */
export function memberSince(member: StaffMemberView): string {
  return member.activatedAt ?? member.createdAt;
}

/** Até quando vale a LGPD (12 meses depois de concluída). */
export function memberLgpdUntil(member: StaffMemberView): string | null {
  const at = member.onboarding.lgpdTrainingAt;
  return at ? new Date(Date.parse(at) + STAFF_TRAINING_VALIDITY_DAYS * DAY_MS).toISOString() : null;
}

type MemberGrant = StaffMemberView['grants'][number];

const grantsOf = (member: StaffMemberView, groupId?: string): MemberGrant[] =>
  groupId ? member.grants.filter((grant) => grant.groupId === groupId) : member.grants;

/** O primeiro acesso temporário que termina; `null` quando nenhum tem data de fim (D45). */
export function memberEndsAt(member: StaffMemberView, groupId?: string): string | null {
  const dates = grantsOf(member, groupId)
    .flatMap((grant) => (grant.endsAt ? [grant.endsAt] : []))
    .sort();
  return dates[0] ?? null;
}

/** Na revisão aberta: falta revisar, ou mantida em `at`; fora dela, quando abre a que vai olhar. */
export type MemberReviewState =
  | { kind: 'pending' }
  | { kind: 'kept'; at: string }
  | { kind: 'next'; opensAt: string };

/** Como está a revisão dos papéis da pessoa (PC4); `null` sem papel que passe por revisão. */
export function memberReviewState(
  member: StaffMemberView,
  now: Date,
  groupId?: string
): MemberReviewState | null {
  const open = openReviewCycle(now);
  const states = grantsOf(member, groupId).flatMap((grant): MemberReviewState[] => {
    if (open && isInReviewCycle(grant, open)) {
      return isReviewedIn(grant, open) && grant.reviewedAt
        ? [{ kind: 'kept', at: grant.reviewedAt }]
        : [{ kind: 'pending' }];
    }
    const next = reviewCycleFor(grant, now);
    return next ? [{ kind: 'next', opensAt: next.opensAt }] : [];
  });
  if (states.some((state) => state.kind === 'pending')) return { kind: 'pending' };
  const kept = states.flatMap((state) => (state.kind === 'kept' ? [state.at] : [])).sort();
  const lastKept = kept.at(-1);
  if (lastKept) return { kind: 'kept', at: lastKept };
  const [opensAt] = states
    .flatMap((state) => (state.kind === 'next' ? [state.opensAt] : []))
    .sort();
  return opensAt ? { kind: 'next', opensAt } : null;
}

/** Treinamento de todos os papéis feito; `null` sem papel. */
export function memberTrainingsDone(member: StaffMemberView): boolean | null {
  if (member.grants.length === 0) return null;
  return member.grants.every((grant) => grant.trainedAt !== null);
}
