import { Store } from 'lucide-react';
import { usePanelTimeZone } from '../../hooks/panelTimeZone';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate } from '../../../../shared/utils/businessDateTime';
import { BackButton } from '../../../../ui/components/BackButton';
import { Skeleton } from '../../../../ui/components/Skeleton';
import type { PartnerEstablishment } from '../../types/partnerHome';
import { EstablishmentTitle } from './EstablishmentTitle';

/** "<" para sair do painel, o nome (ou "Todos") que abre o filtro e a data embaixo (D27). */
export function PartnerHomeHeader({
  establishments,
  filterName,
  otherPending,
  onOpenFilter,
  onBack,
  loading = false,
}: {
  /** Moldura da abertura (D40): o nome ainda não chegou e vem em skeleton. */
  loading?: boolean;
  establishments: PartnerEstablishment[];
  filterName: string | null;
  otherPending: boolean;
  onOpenFilter: () => void;
  onBack: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { timeZone } = usePanelTimeZone();
  const name =
    filterName ??
    (establishments.length === 1 ? (establishments[0]?.name ?? '') : t('partnerPanel.filter.all'));
  return (
    <div>
      <div className="flex items-center gap-1">
        <BackButton label={t('partnerPanel.backToGuide')} onClick={onBack} />
        {/* Identidade do parceiro no painel (DESIGN.md §2.2): o roxo marca a área de parceiro. */}
        <span
          aria-hidden="true"
          className="mr-1 w-9 h-9 shrink-0 rounded-control bg-partner-soft border border-partner-line text-partner flex items-center justify-center"
        >
          <Store size={18} />
        </span>
        {loading ? (
          <Skeleton className="h-8 w-48" />
        ) : (
          <EstablishmentTitle
            name={name}
            canChoose={establishments.length > 1}
            compact={!filterName && establishments.length > 1}
            otherPending={otherPending}
            onOpen={onOpenFilter}
          />
        )}
      </div>
      <p className="pl-[88px] text-meta text-ink-muted first-letter:uppercase">
        {formatBusinessDate(
          new Date().toISOString(),
          i18n.language,
          {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          },
          timeZone
        )}
      </p>
    </div>
  );
}
