import type { Translate } from '../../../../../shared/i18n/translate';
import {
  STAFF_TRAINING_VALIDITY_DAYS,
  type StaffGrantView,
  type StaffMemberStatus,
  type StaffMemberView,
} from '../../../types/staffConsole';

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

/** O primeiro papel que vence. */
export function memberGrantsUntil(member: StaffMemberView): string | null {
  const dates = member.grants.map((grant) => grant.expiresAt).sort();
  return dates[0] ?? null;
}

/** Treinamento de todos os papéis feito; `null` sem papel. */
export function memberTrainingsDone(member: StaffMemberView): boolean | null {
  if (member.grants.length === 0) return null;
  return member.grants.every((grant) => grant.trainedAt !== null);
}
