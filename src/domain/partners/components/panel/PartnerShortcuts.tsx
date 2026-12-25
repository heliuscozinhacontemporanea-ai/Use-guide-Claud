import { CalendarDays, Home, LayoutGrid, type LucideIcon, Menu, Wallet } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { scrollLeftToShow } from '../../../../ui/components/FilterPills';
import { Skeleton } from '../../../../ui/components/Skeleton';
import { PARTNER_PANEL_TABS, type PartnerPanelTab } from './partnerPanelTabs';

// Cinco lado a lado (2rem = 4 espaços de 0,5rem); com menos, centraliza. Com a letra grande, cada atalho
// fica da largura da maior palavra e a fileira rola de lado, em vez de cortar o nome (P17, V14).
const TAB_BOX =
  'basis-[calc((100%-2rem)/5)] min-w-min shrink-0 aspect-square min-h-11 rounded-control';
const ROW = 'flex justify-center-safe gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 py-0.5';

const ICONS: Record<PartnerPanelTab, LucideIcon> = {
  home: Home,
  agenda: CalendarDays,
  catalog: LayoutGrid,
  earnings: Wallet,
  more: Menu,
};

/**
 * Atalhos no topo, em quadrados com ícone e nome (D27); o painel não tem barra inferior. Só as abas
 * dos segmentos do parceiro; a do catálogo leva o nome do que ele vende ("Passeios", "Ofertas").
 */
export function PartnerShortcuts({
  value,
  onChange,
  tabs = PARTNER_PANEL_TABS,
  catalogLabel = 'catalog',
}: {
  value: PartnerPanelTab;
  onChange: (tab: PartnerPanelTab) => void;
  tabs?: readonly PartnerPanelTab[];
  /** Chave em `partnerPanel.catalogTab` (ou `catalog`, o nome genérico). */
  catalogLabel?: string;
}) {
  const { t } = useTranslation();
  const rowRef = useRef<HTMLElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a rolagem acompanha a troca de aba.
  useEffect(() => {
    const row = rowRef.current;
    const current = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (row && current) row.scrollLeft = scrollLeftToShow(row, current);
  }, [value]);

  return (
    <nav
      ref={rowRef}
      aria-label={t('partnerPanel.shortcuts')}
      data-tour="shortcuts"
      className={cn('relative', ROW)}
    >
      {tabs.map((tab) => {
        const Icon = ICONS[tab];
        const active = tab === value;
        return (
          <button
            key={tab}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(tab)}
            className={cn(
              TAB_BOX,
              'press border flex flex-col items-center justify-center gap-1 focus-visible:ring-2 focus-visible:ring-teal-400/50',
              active ? 'bg-ink text-app border-ink' : 'bg-surface border-line text-ink'
            )}
          >
            <Icon size={22} aria-hidden="true" />
            <span
              className={cn(
                'px-0.5 text-caption font-semibold tracking-tight leading-tight text-center',
                active ? 'text-app' : 'text-ink-muted'
              )}
            >
              {tab === 'catalog' && catalogLabel !== 'catalog'
                ? t(`partnerPanel.catalogTab.${catalogLabel}`)
                : t(`partnerPanel.tabs.${tab}`)}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

/** Linha de abas enquanto o painel ainda não sabe quais são (aparelho novo, D40): cheia, com cinco. */
export function PanelTabsSkeleton() {
  return (
    <div aria-hidden="true" className={ROW}>
      {[0, 1, 2, 3, 4].map((slot) => (
        <Skeleton key={slot} className={TAB_BOX} />
      ))}
    </div>
  );
}
