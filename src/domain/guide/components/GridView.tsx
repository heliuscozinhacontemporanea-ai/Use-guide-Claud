import { type ReactNode, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BOTTOM_NAV_CLEARANCE } from '../../../shared/constants/bottomNav';
import { Skeleton } from '../../../ui/components/Skeleton';
import { useGuideCatalog } from '../hooks/useGuideCatalog';
import { useVisitSeed } from '../hooks/useVisitSeed';
import { featuredPoolOf } from '../types/featuredListing';
import type { GuideItem } from '../types/guide';
import { byOrganicRank, placePaidSlots } from '../utils/featuredOrdering';
import { listSeed, seededRandom } from '../utils/visitRandom';
import { ShowcaseCard } from './ShowcaseCard';
import { SponsoredInfoSheet } from './SponsoredInfoSheet';

interface GridViewProps {
  category: GuideItem['category'];
  onSelectItem: (item: GuideItem) => void;
  renderFavorite?: (item: GuideItem) => ReactNode;
}

/** Lista de uma categoria fora das abas (hoje, as dicas da Explorar), com cartões de vitrine. */
export function GridView({ category, onSelectItem, renderFavorite }: GridViewProps) {
  const { t } = useTranslation();
  const { events: dbEvents, items: dbItems, featured, loading } = useGuideCatalog();
  const [sponsoredInfo, setSponsoredInfo] = useState(false);
  const visitSeed = useVisitSeed();

  const { items, featuredIds } = useMemo(() => {
    // Eventos seguem a ordem de data do catálogo; as outras listas, nota e avaliações (D11).
    const organic =
      category === 'event'
        ? dbEvents
        : dbItems.filter((item: GuideItem) => item.category === category).sort(byOrganicRank);
    const pool = new Set(featuredPoolOf(featured, [category]));
    return placePaidSlots(
      organic,
      organic.filter((item) => pool.has(item.id)),
      featured.slots,
      seededRandom(listSeed(visitSeed, category))
    );
  }, [category, dbEvents, dbItems, featured, visitSeed]);

  return (
    <div className="px-4 relative z-10" style={{ paddingBottom: BOTTOM_NAV_CLEARANCE }}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {loading
          ? [1, 2, 3].map((i) => (
              <Skeleton key={i} className="aspect-[16/14] w-full rounded-card" />
            ))
          : items.map((item, index) => (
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
        {!loading && items.length === 0 && (
          <p className="text-center py-20 text-body text-ink-muted">{t('explore.tabs.empty')}</p>
        )}
      </div>
      <SponsoredInfoSheet open={sponsoredInfo} onOpenChange={setSponsoredInfo} />
    </div>
  );
}
