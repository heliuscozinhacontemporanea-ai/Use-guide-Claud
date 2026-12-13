import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { stableErrorCode } from '../../../../../shared/utils/stableErrorCode';
import { keepStaffGrantUseCase } from '../../../application/usecases/keepStaffGrantUseCase';
import { refreshStaffTeam } from '../../../hooks/useStaffTeamData';
import type { ConsoleMe, StaffReviewItemView } from '../../../types/staffConsole';
import { staffConsolePages } from '../staffConsolePages';

/**
 * "Manter" é um toque e relê a revisão; "Tirar" abre a página do motivo (EQ11b). Uma linha por vez:
 * enquanto uma confirmação não volta, os botões daquela linha ficam parados.
 */
export function useStaffReviewActions(me: ConsoleMe) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const nameOf = (item: StaffReviewItemView) => item.displayName ?? t('common.unknownPerson');

  const keep = async (item: StaffReviewItemView) => {
    if (busy) return;
    setBusy(item.grantId);
    setError(null);
    try {
      await keepStaffGrantUseCase(item.grantId);
      await refreshStaffTeam(me, ['review', 'directory']);
      setAnnouncement(
        t('review.keptAnnounce', { name: nameOf(item), role: t(`roleNames.${item.roleId}`) })
      );
    } catch (failure) {
      setError(stableErrorCode(failure));
    } finally {
      setBusy(null);
    }
  };

  const remove = (item: StaffReviewItemView) =>
    staffConsolePages.push({
      view: 'reviewRemove',
      grantId: item.grantId,
      roleId: item.roleId,
      name: nameOf(item),
      group: item.groupName,
    });

  return { busy, error, announcement, keep, remove, nameOf };
}

export type StaffReviewActions = ReturnType<typeof useStaffReviewActions>;
