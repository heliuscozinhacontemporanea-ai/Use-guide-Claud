import type { usePartnerPanelHome } from '../../hooks/usePartnerPanelHome';
import { PartnerHomeHeader } from './PartnerHomeHeader';
import { PanelTabsSkeleton, PartnerShortcuts } from './PartnerShortcuts';
import type { PartnerPanelTab } from './partnerPanelTabs';

/** Cabeçalho do Início e os atalhos; somem no modo Personalizar (p03). */
export function PartnerPanelTop({
  home,
  tab,
  onTabChange,
  onBack,
  tabs,
  catalogLabel,
}: {
  home: ReturnType<typeof usePartnerPanelHome>;
  tab: PartnerPanelTab;
  onTabChange: (tab: PartnerPanelTab) => void;
  onBack: () => void;
  /** `null`: segmentos ainda desconhecidos (aparelho novo, D40), abas em skeleton. */
  tabs: readonly PartnerPanelTab[] | null;
  catalogLabel: string;
}) {
  if (home.cards.editing) return null;
  return (
    <>
      {tab === 'home' && (
        <PartnerHomeHeader
          // Até a lista de estabelecimentos chegar, o nome fica em skeleton (não "Todos", D40).
          loading={home.loading && !home.data}
          establishments={home.establishments}
          filterName={home.filterName}
          otherPending={home.otherPending}
          onOpenFilter={() => home.setSheetOpen(true)}
          onBack={onBack}
        />
      )}
      {tabs ? (
        <PartnerShortcuts
          value={tab}
          onChange={onTabChange}
          tabs={tabs}
          catalogLabel={catalogLabel}
        />
      ) : (
        <PanelTabsSkeleton />
      )}
    </>
  );
}
