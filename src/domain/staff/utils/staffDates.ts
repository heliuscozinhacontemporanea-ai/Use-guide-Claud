import { formatBusinessDate } from '../../../shared/utils/businessDateTime';
import { type ConsoleMe, STAFF_TRAINING_VALIDITY_DAYS } from '../types/staffConsole';

const DAY_MS = 86_400_000;

/** "6 de jun. de 2027", no dia de Brasília (conta da plataforma, AGENTS.md §1). */
export function formatStaffDate(iso: string, locale: string): string {
  return formatBusinessDate(iso, locale, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "dez. de 2027": validade de treinamento, que vence no mês. */
export function formatStaffMonth(iso: string, locale: string): string {
  return formatBusinessDate(iso, locale, { month: 'short', year: 'numeric' });
}

/**
 * Até quando o termo e os treinamentos estão em dia (EN6, IN0b): o primeiro que vence entre a LGPD e
 * os treinamentos dos papéis. `null` quando falta algum.
 */
export function staffTrainingsValidUntil(me: ConsoleMe): string | null {
  const done = me.onboardingDone;
  const { onboarding } = me.member;
  const roleIds = [...new Set(me.member.grants.map((grant) => grant.roleId))];
  if (!done.confidentiality || !done.lgpdTraining) return null;
  if (roleIds.some((roleId) => !done.roleTrainings[roleId])) return null;
  const dates = [
    onboarding.lgpdTrainingAt,
    ...roleIds.map((id) => onboarding.roleTrainings[id]?.at),
  ]
    .filter((at): at is string => Boolean(at))
    .map((at) => Date.parse(at));
  if (dates.length === 0) return null;
  return new Date(Math.min(...dates) + STAFF_TRAINING_VALIDITY_DAYS * DAY_MS).toISOString();
}
