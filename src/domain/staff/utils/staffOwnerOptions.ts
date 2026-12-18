import type { Translate } from '../../../shared/i18n/translate';
import type { StaffOwnerCandidateView } from '../types/staffConsole';

export interface StaffOwnerOption {
  uid: string;
  label: string;
}

/**
 * Quem pode cuidar de um grupo, como opção da lista (EQ3b, EQ5b): "Rui P. · Líder de atendimento", a
 * própria pessoa com "(você)" e o Responsável pelo nome do papel; em ordem de nome no idioma da tela.
 */
export function staffOwnerOptions(
  candidates: readonly StaffOwnerCandidateView[],
  meUid: string,
  t: Translate,
  locale: string
): StaffOwnerOption[] {
  return candidates
    .map((candidate) => {
      const person = candidate.displayName ?? t('common.unknownPerson');
      const name = candidate.uid === meUid ? t('handover.you', { name: person }) : person;
      const role = candidate.roleId === null ? t('ownerRole') : t(`roleNames.${candidate.roleId}`);
      return { uid: candidate.uid, name, role };
    })
    .sort((a, b) => a.name.localeCompare(b.name, locale))
    .map(({ uid, name, role }) => ({ uid, label: t('handover.candidate', { name, role }) }));
}
