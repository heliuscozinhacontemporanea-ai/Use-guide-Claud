import type { Translate } from '../../../shared/i18n/translate';
import type { StaffMemberView, StaffScopeView } from '../types/staffConsole';

/** Nome da pessoa na equipe; sem nome (desligada), "pessoa que saiu da equipe". */
export function staffMemberName(
  member: Pick<StaffMemberView, 'displayName'>,
  t: Translate
): string {
  return member.displayName ?? t('common.unknownPerson');
}

/** "as contas e o treinamento", "en, fr e pt-BR": lista com o "e" do idioma. */
export function joinStaffList(items: string[], locale: string): string {
  return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(items);
}

/** Idiomas do escopo; vazio vale para todos. */
export function staffLocalesText(scope: StaffScopeView, t: Translate, locale: string): string {
  return scope.locales.length > 0 ? joinStaffList(scope.locales, locale) : t('scope.allLocales');
}

/** Destinos do escopo pelo nome; vazio vale para todos. */
export function staffDestinationsText(scope: StaffScopeView, t: Translate, locale: string): string {
  if (scope.destinations.length === 0) return t('scope.allDestinations');
  const names = scope.destinations.map((slug) => t(`destinations.${slug}`, { defaultValue: slug }));
  return joinStaffList(names, locale);
}

/** "pt-BR · todos os destinos": o escopo de um papel numa linha. */
export function staffScopeText(scope: StaffScopeView, t: Translate, locale: string): string {
  return [staffLocalesText(scope, t, locale), staffDestinationsText(scope, t, locale)].join(
    t('common.listSeparator')
  );
}
