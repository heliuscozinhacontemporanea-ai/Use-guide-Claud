import { type ReactNode, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BOTTOM_NAV_CLEARANCE } from '../../../shared/constants/bottomNav';
import { TAB_FILTERS } from '../../../shared/constants/navigation';
import { useLocalizedRouting } from '../../../shared/hooks/useLocalizedRouting';
import type { RouteKey } from '../../../shared/i18n';
import { FilterPills } from '../../../ui/components/FilterPills';
import { Skeleton } from '../../../ui/components/Skeleton';
import { destinationBySlug } from '../data/destinations';
import { useGuideCatalog } from '../hooks/useGuideCatalog';
import { useVisitSeed } from '../hooks/useVisitSeed';
import { useDestinationContextStore } from '../stores/destinationContextStore';
import type { GuideItem } from '../types/guide';
import { scopeToDestination } from '../utils/destinationListing';
import { orderTabListing } from '../utils/tabListing';
import { listSeed, seededRandom } from '../utils/visitRandom';
import { DestinationContextBar } from './destinations/DestinationContextBar';
import { ShowcaseCard } from './ShowcaseCard';
import { SponsoredInfoSheet } from './SponsoredInfoSheet';

interface TabListViewProps {
  tab: keyof typeof TAB_FILTERS;
  routeKey: RouteKey;
  onSelectItem: (item: GuideItem) => void;
  renderFavorite?: (item: GuideItem) => ReactNode;
}

/**
 * Abas Experiências e Serviços (D37 item 8): as pílulas filtram a lista e cada uma tem a URL da
 * categoria, que continua indexável. Trocar de pílula substitui a entrada do histórico.
 */
export function TabListView({ tab, routeKey, onSelectItem, renderFavorite }: TabListViewProps) {
  const { t } = useTranslation();
  const { goTo } = useLocalizedRouting();
  const { items, events, featured, loading } = useGuideCatalog();
  const destination = destinationBySlug(useDestinationContextStore((state) => state.slug));
  const [sponsoredInfo, setSponsoredInfo] = useState(false);
  const filters = TAB_FILTERS[tab];
  const visitSeed = useVisitSeed();

  const { items: list, featuredIds } = useMemo(
    () =>
      orderTabListing(
        routeKey,
        scopeToDestination(items, destination),
        scopeToDestination(events, destination),
        featured,
        seededRandom(listSeed(visitSeed, routeKey))
      ),
    [routeKey, items, events, featured, destination, visitSeed]
  );

  return (
    <div className="relative z-10 space-y-3" style={{ paddingBottom: BOTTOM_NAV_CLEARANCE }}>
      <DestinationContextBar count={list.length} />
      <FilterPills
        label={t(`navigation.${tab}`)}
        value={routeKey}
        onChange={(next) => goTo(next, '', { replace: true })}
        options={filters.map((filter) => ({
          value: filter.routeKey,
          label: t(filter.translationKey),
          icon: filter.icon,
        }))}
      />
      <div className="px-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {loading
          ? [1, 2, 3].map((i) => (
              <Skeleton key={i} className="aspect-[16/14] w-full rounded-card" />
            ))
          : list.map((item, index) => (
              <ShowcaseCard
                key={item.id}
                item={item}
                priority={index === 0}
                onClick={() => onSelectItem(item)}
                sponsored={featuredIds.has(item.id)}
                onSponsoredInfo={() => setSponsoredInfo(true)}
                favorite={renderFavorite?.(item)}
              />
            ))}
        {!loading && list.length === 0 && (
          <p className="text-center py-20 text-body text-ink-muted">{t('explore.tabs.empty')}</p>
        )}
      </div>
      <SponsoredInfoSheet open={sponsoredInfo} onOpenChange={setSponsoredInfo} />
    </div>
  );
}
