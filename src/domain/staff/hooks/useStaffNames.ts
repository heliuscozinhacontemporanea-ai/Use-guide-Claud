import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ConsoleMe } from '../types/staffConsole';
import { staffMemberName } from '../utils/staffText';
import { useStaffDirectory } from './useStaffTeamData';

/**
 * Nome de quem propôs, convidou ou cuida de um grupo, pelo uid. Quem não está mais na equipe (ou
 * ainda não carregou) aparece como "pessoa que saiu da equipe".
 */
export function useStaffNames(me: ConsoleMe): (uid: string | null) => string {
  const { t } = useTranslation();
  const { data } = useStaffDirectory(me);
  return useMemo(() => {
    const names = new Map<string, string>();
    for (const member of data ?? []) names.set(member.uid, staffMemberName(member, t));
    names.set(me.member.uid, staffMemberName(me.member, t));
    return (uid) => (uid ? names.get(uid) : undefined) ?? t('common.unknownPerson');
  }, [data, me.member, t]);
}
