import { formatBusinessDate } from '../../../shared/utils/businessDateTime';
import { type ConsoleMe, STAFF_TRAINING_VALIDITY_DAYS } from '../types/staffConsole';

const DAY_MS = 86_400_000;

/** "6 de jun. de 2027", no dia de Brasília (conta da plataforma, AGENTS.md §1). */
export function formatStaffDate(iso: string, locale: string): string {
  return formatBusinessDate(iso, locale, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "8 de dez." no ano corrente e "8 de dez. de 2025" fora dele: data curta de linha de lista (EQ2). */
export function formatStaffShortDate(iso: string, locale: string, now: Date = new Date()): string {
  const year = (value: string) => formatBusinessDate(value, 'en', { year: 'numeric' });
  if (year(iso) !== year(now.toISOString())) return formatStaffDate(iso, locale);
  return formatBusinessDate(iso, locale, { day: 'numeric', month: 'short' });
}

/** "dez. de 2027": validade de treinamento, que vence no mês. */
export function formatStaffMonth(iso: string, locale: string): string {
  return formatBusinessDate(iso, locale, { month: 'short', year: 'numeric' });
}

/** "junho": o mês em que a próxima revisão de acessos abre (D45). */
export function formatStaffMonthName(iso: string, locale: string): string {
  return formatBusinessDate(iso, locale, { month: 'long' });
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
