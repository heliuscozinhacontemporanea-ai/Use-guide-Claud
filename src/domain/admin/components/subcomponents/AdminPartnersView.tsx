import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { EmailText } from '../../../../ui/components/EmailText';
import { LetterAvatar } from '../../../../ui/components/LetterAvatar';
import { ListEmpty, ListLoading } from '../../../../ui/components/ListState';
import { StatusText } from '../../../../ui/components/StatusText';
import { BUTTON_DANGER, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import type { AdminPartnerSummary } from '../../types/admin';

interface AdminPartnersViewProps {
  partners: AdminPartnerSummary[];
  isLoading: boolean;
  onToggleStatus: (partner: AdminPartnerSummary) => Promise<void>;
  onDeletePartner: (partner: AdminPartnerSummary) => Promise<void>;
}

export function AdminPartnersView({
  partners,
  isLoading,
  onToggleStatus,
  onDeletePartner,
}: AdminPartnersViewProps) {
  const { t } = useTranslation();
  if (isLoading) return <ListLoading label={t('adminPanel.partners.loading')} />;
  if (partners.length === 0) return <ListEmpty message={t('adminPanel.partners.empty')} />;

  return (
    <ul className="space-y-3">
      {partners.map((partner) => {
        const suspended = partner.status === 'suspended';
        return (
          <li
            key={partner.id}
            className="p-4 rounded-card bg-surface border border-line flex flex-col sm:flex-row sm:items-center gap-4"
          >
            <div className="flex-1 min-w-0 flex items-start gap-3">
              <LetterAvatar name={partner.businessName} />
              <div className="min-w-0 space-y-0.5">
                <h2 className="text-body font-semibold text-ink break-words">
                  {partner.businessName}
                </h2>
                <p className="text-meta text-ink-muted break-words">
                  {[partner.firstName, partner.lastName].filter(Boolean).join(' ')}
                </p>
                <p className="text-meta text-ink-muted break-words">
                  <EmailText email={partner.email} />
                </p>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-ink-muted">
                  <StatusText tone={suspended ? 'danger' : 'success'}>
                    {t(
                      suspended
                        ? 'adminPanel.partners.statusSuspended'
                        : 'adminPanel.partners.statusActive'
                    )}
                  </StatusText>
                  {t('adminPanel.partners.listings', { count: partner.listingsCount })}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onToggleStatus(partner)}
                className={cn(BUTTON_SECONDARY, 'flex-1 sm:flex-none')}
              >
                {t(suspended ? 'adminPanel.partners.reactivate' : 'adminPanel.partners.suspend')}
              </button>
              <button
                type="button"
                onClick={() => onDeletePartner(partner)}
                aria-label={t('adminPanel.partners.delete', { name: partner.businessName })}
                className={cn(BUTTON_DANGER, 'size-11 px-0 flex items-center justify-center')}
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
