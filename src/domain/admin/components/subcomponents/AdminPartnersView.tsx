import { Ban, CheckCircle, Clock, RefreshCw, Trash2, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import type { AdminPartnerSummary } from '../../types/admin';

const STATUS_BADGE: Record<
  AdminPartnerSummary['status'],
  {
    labelKey: 'adminPanel.partners.statusActive' | 'adminPanel.partners.statusSuspended';
    className: string;
    icon: typeof Clock;
  }
> = {
  active: {
    labelKey: 'adminPanel.partners.statusActive',
    className: 'text-success',
    icon: CheckCircle,
  },
  suspended: {
    labelKey: 'adminPanel.partners.statusSuspended',
    className: 'text-danger',
    icon: Ban,
  },
};

const ROW_BUTTON =
  'flex-1 sm:flex-none min-h-[44px] px-6 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all focus-visible:ring-2 focus-visible:ring-teal-400/50';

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
  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="animate-spin text-seal mx-auto" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6" id="partners-view-container">
      <div className="pb-2">
        <h2 className="text-2xl font-display font-extrabold tracking-tight">
          {t('adminPanel.partners.title')}
        </h2>
        <p className="text-[10px] text-white/50 uppercase font-black tracking-[0.2em] mt-1">
          {t('adminPanel.partners.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4" id="partners-list-grid">
        {partners.map((partner) => (
          <div
            key={partner.id}
            className="glassmorphism rounded-[2rem] p-6 flex flex-col sm:flex-row items-center justify-between gap-6 hover:bg-white/[0.05] transition-all group"
            id={`partner-row-${partner.id}`}
          >
            <div className="flex items-center gap-5 w-full sm:w-auto">
              <div className="w-14 h-14 rounded-2xl bg-seal-soft flex items-center justify-center text-seal group-hover:scale-110 transition-transform">
                <Users size={24} />
              </div>
              <div>
                <h4 className="text-lg font-bold text-white uppercase tracking-tight">
                  {partner.businessName}
                </h4>
                <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest">
                  {t('adminPanel.partners.ownerLine', {
                    name: [partner.firstName, partner.lastName].filter(Boolean).join(' '),
                    email: partner.email,
                  })}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <span className="px-2 py-0.5 rounded-md bg-white/5 text-[8px] font-black uppercase text-white/50 border border-white/10">
                    {t('adminPanel.partners.listings', { count: partner.listingsCount })}
                  </span>
                  {(() => {
                    const badge = STATUS_BADGE[partner.status];
                    const StatusIcon = badge.icon;
                    return (
                      <div className={cn('flex items-center gap-1', badge.className)}>
                        <StatusIcon size={10} aria-hidden="true" />
                        <span className="text-[8px] font-black uppercase italic">
                          {t(badge.labelKey)}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end border-t sm:border-t-0 border-white/5 pt-4 sm:pt-0">
              <button
                type="button"
                onClick={() => onToggleStatus(partner)}
                className={cn(
                  ROW_BUTTON,
                  partner.status === 'suspended'
                    ? 'bg-success-soft text-success hover:bg-emerald-500 hover:text-black'
                    : 'bg-warn-soft text-warn hover:bg-amber-500 hover:text-black'
                )}
                id={`btn-status-${partner.id}`}
              >
                {partner.status === 'suspended'
                  ? t('adminPanel.partners.reactivate')
                  : t('adminPanel.partners.suspend')}
              </button>

              <button
                type="button"
                onClick={() => onDeletePartner(partner)}
                aria-label={t('adminPanel.partners.delete', { name: partner.businessName })}
                className="w-11 h-11 flex items-center justify-center rounded-xl bg-danger-soft text-danger hover:bg-rose-500 hover:text-on-fill transition-all shadow-lg shadow-rose-500/10 focus-visible:ring-2 focus-visible:ring-teal-400/50"
                id={`btn-delete-${partner.id}`}
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
        {partners.length === 0 && (
          <div className="py-24 text-center border-2 border-dashed border-white/5 rounded-[3rem]">
            <p className="text-[10px] text-white/50 font-black uppercase tracking-widest">
              {t('adminPanel.partners.empty')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
