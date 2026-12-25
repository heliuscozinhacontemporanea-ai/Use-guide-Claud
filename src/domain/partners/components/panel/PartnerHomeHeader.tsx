import { Store } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate } from '../../../../shared/utils/businessDateTime';
import { BackButton } from '../../../../ui/components/BackButton';
import { Skeleton } from '../../../../ui/components/Skeleton';
import { usePanelTimeZone } from '../../hooks/panelTimeZone';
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
    // Com a letra grande, o nome desce para baixo do "<" e usa a largura toda (P17).
    <div className="flex flex-wrap items-start gap-x-1">
      <div className="flex min-h-11 items-center gap-x-1">
        <BackButton label={t('partnerPanel.backToGuide')} onClick={onBack} />
        {/* Identidade do parceiro no painel (DESIGN.md §2.2): o roxo marca a área de parceiro. */}
        <Store size={24} className="mr-2 shrink-0 text-partner" aria-hidden="true" />
      </div>
      <div className="@container min-w-[min(12rem,100%)] flex-1">
        {loading ? (
          <div className="flex min-h-11 items-center">
            <Skeleton className="h-8 w-48" />
          </div>
        ) : (
          <EstablishmentTitle
            name={name}
            canChoose={establishments.length > 1}
            compact={!filterName && establishments.length > 1}
            otherPending={otherPending}
            onOpen={onOpenFilter}
          />
        )}
        <p className="text-meta text-ink-muted first-letter:uppercase">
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
    </div>
  );
}
