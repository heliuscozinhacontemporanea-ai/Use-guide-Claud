import { useTranslation } from 'react-i18next';
import { useUI } from '../../../shared/stores/useUIStore';
import { deletePartnerProfileUseCase, updatePartnerStatusUseCase } from '../../partners';
import type { AdminPartnerSummary } from '../types/admin';

interface UseAdminPartnerActionsParams {
  patchPartner: (id: string, patch: Partial<AdminPartnerSummary>) => void;
  removePartner: (id: string) => void;
}

export function useAdminPartnerActions({
  patchPartner,
  removePartner,
}: UseAdminPartnerActionsParams) {
  const { t } = useTranslation();
  const { showToast, confirmAction } = useUI();

  const handleToggleStatus = async (partner: AdminPartnerSummary) => {
    const suspending = partner.status === 'active';
    const action = suspending ? 'suspend' : 'reactivate';
    const confirmed = await confirmAction(t(`adminPanel.partners.${action}Message`), {
      title: t(`adminPanel.partners.${action}Title`, { name: partner.businessName }),
      confirmLabel: t(`adminPanel.partners.${action}`),
      ...(suspending ? { tone: 'danger' as const } : {}),
    });
    if (!confirmed) return;
    const status = suspending ? 'suspended' : 'active';
    try {
      await updatePartnerStatusUseCase(partner.id, status);
      patchPartner(partner.id, { status });
      showToast(t(`adminPanel.partners.${suspending ? 'suspended' : 'reactivated'}`), 'success');
    } catch {
      showToast(t('adminPanel.partners.statusError'), 'error');
    }
  };

  const handleDeletePartner = async (partner: AdminPartnerSummary) => {
    const confirmed = await confirmAction(t('adminPanel.partners.deleteMessage'), {
      title: t('adminPanel.partners.deleteTitle', { name: partner.businessName }),
      confirmLabel: t('adminPanel.partners.deleteConfirm'),
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deletePartnerProfileUseCase(partner.id);
      removePartner(partner.id);
      showToast(t('adminPanel.partners.deleted'), 'success');
    } catch {
      showToast(t('adminPanel.partners.deleteError'), 'error');
    }
  };

  return { handleToggleStatus, handleDeletePartner };
}
