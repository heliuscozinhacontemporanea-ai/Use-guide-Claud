import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useUIStore } from '../../../shared/stores/useUIStore';
import { useStaffSession } from '../context/StaffSessionContext';

/**
 * O `<` do primeiro acesso e do Antes de começar: confirma e sai do console. Sem a senha criada,
 * avisa que a volta exige um convite novo.
 */
export function useLeaveConsole(): (hasPassword: boolean) => Promise<void> {
  const { t } = useTranslation();
  const { signOut } = useStaffSession();
  const confirmAction = useUIStore((store) => store.confirmAction);
  return useCallback(
    async (hasPassword: boolean) => {
      const confirmed = await confirmAction(
        t(hasPassword ? 'leave.body' : 'leave.bodyNoPassword'),
        {
          title: t('leave.title'),
          confirmLabel: t('leave.confirm'),
        }
      );
      if (confirmed) await signOut();
    },
    [t, signOut, confirmAction]
  );
}
