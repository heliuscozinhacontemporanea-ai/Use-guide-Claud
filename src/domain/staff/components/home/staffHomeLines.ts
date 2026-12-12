import type { Translate } from '../../../../shared/i18n/translate';
import type { StaffGrantView, StaffMemberView } from '../../types/staffConsole';
import { joinStaffList, staffMemberName } from '../../utils/staffText';

/** O que falta no primeiro acesso de alguém ("as contas e o treinamento"). */
export function onboardingMissing(member: StaffMemberView, t: Translate, locale: string): string {
  const { onboarding } = member;
  const missing = [
    ...(onboarding.confidentialityAcceptedAt ? [] : [t('home.missing.confidentiality')]),
    ...(onboarding.lgpdTrainingAt ? [] : [t('home.missing.lgpd')]),
    ...(onboarding.declarationsAt ? [] : [t('home.missing.accounts')]),
    ...(member.grants.some((grant) => !grant.trainedAt) ? [t('home.missing.training')] : []),
  ];
  return joinStaffList(missing, locale);
}

/** "Lia S. · faltam as contas e o treinamento", ou "2 pessoas". */
export function onboardingLine(
  members: readonly StaffMemberView[],
  t: Translate,
  locale: string
): string {
  const [first] = members;
  if (members.length === 1 && first) {
    const missing = onboardingMissing(first, t, locale);
    const name = staffMemberName(first, t);
    return missing ? t('home.onboardingOne', { name, missing }) : name;
  }
  return t('home.onboardingMany', { count: members.length });
}

/** "Fábio L. → Atendimento 2", ou "Fábio L. → Atendimento 2 e mais 2". */
export function grantsLine(
  grants: readonly StaffGrantView[],
  nameOf: (uid: string) => string,
  t: Translate
): string {
  const [first] = grants;
  if (!first) return '';
  const line = t('home.grantLine', {
    person: nameOf(first.uid),
    role: t(`roleNames.${first.roleId}`),
  });
  return grants.length > 1 ? t('home.grantsMore', { first: line, count: grants.length - 1 }) : line;
}
