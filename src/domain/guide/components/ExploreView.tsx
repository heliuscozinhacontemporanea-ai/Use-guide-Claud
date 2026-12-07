import { type ReactNode, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { BOTTOM_NAV_CLEARANCE } from '../../../shared/constants/bottomNav';
import { useLocalizedRouting } from '../../../shared/hooks/useLocalizedRouting';
import { OfflineNotice } from '../../../ui/components/OfflineState';
import { SearchPill } from '../../../ui/components/SearchPill';
import { useExploreSections } from '../hooks/useExploreSections';
import { useGuideCatalog } from '../hooks/useGuideCatalog';
import { usePullToRefresh } from '../hooks/usePullToRefresh';
import { useVisitSeed } from '../hooks/useVisitSeed';
import type { GuideItem } from '../types/guide';
import { orderHighlights } from '../utils/highlights';
import { listSeed, seededRandom } from '../utils/visitRandom';
import { DestinationsRail } from './destinations/DestinationsRail';
import { CatalogUnavailable } from './explore/CatalogUnavailable';
import { ExploreSection } from './explore/ExploreSection';
import { EXPLORE_SECTIONS } from './explore/exploreSections';
import { PullRefreshIndicator } from './explore/PullRefreshIndicator';
import { SponsoredInfoSheet } from './SponsoredInfoSheet';

interface ExploreViewProps {
  onSelectItem: (item: GuideItem) => void;
  onOpenSearch: () => void;
  renderFavorite?: (item: GuideItem) => ReactNode;
  /** Condições do vento, do domínio climawind, montadas em src/app. */
  conditions?: ReactNode;
}

const SEARCH_PHRASES = [
  'destination',
  'tours',
  'events',
  'stays',
  'restaurants',
  'transfers',
  'rentals',
] as const;

export function ExploreView({
  onSelectItem,
  onOpenSearch,
  renderFavorite,
  conditions,
}: ExploreViewProps) {
  const { t } = useTranslation();
  const { goTo, destinationPathFor, destinationsIndexPath } = useLocalizedRouting();
  const navigate = useNavigate();
  const { items, events, featured, destinationPhotos, loading, error, retry, availability } =
    useGuideCatalog();
  const { pullDistance, isPulling, isRefreshing } = usePullToRefresh();
  const [sponsoredInfo, setSponsoredInfo] = useState(false);

  const visitSeed = useVisitSeed();
  const highlights = useMemo(
    () => orderHighlights(items, events, featured, seededRandom(listSeed(visitSeed, 'highlights'))),
    [items, events, featured, visitSeed]
  );
  const sectionFor = useExploreSections({ items, events });
  const sections = useMemo(
    () => EXPLORE_SECTIONS.map((config) => ({ config, ...sectionFor(config.category) })),
    [sectionFor]
  );
  const phrases = useMemo(() => SEARCH_PHRASES.map((key) => t(`explore.search.${key}`)), [t]);

  const transformStyle =
    pullDistance > 0
      ? {
          transform: `translate3d(0, ${pullDistance}px, 0)`,
          transition: isPulling ? 'none' : 'transform 250ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        }
      : undefined;

  return (
    <>
      <PullRefreshIndicator
        pullDistance={pullDistance}
        isPulling={isPulling}
        isRefreshing={isRefreshing}
      />

      <div
        className="space-y-4 relative z-10"
        style={{ ...transformStyle, paddingBottom: BOTTOM_NAV_CLEARANCE }}
      >
        <div className="px-4">
          <SearchPill label={t('explore.search.label')} phrases={phrases} onClick={onOpenSearch} />
        </div>

        {availability === 'stale' && (
          <div className="px-4">
            <OfflineNotice message={t('explore.offline.stale')} />
          </div>
        )}

        <DestinationsRail
          photos={destinationPhotos}
          onOpen={(slug) => navigate(destinationPathFor(slug))}
          onSeeAll={() => navigate(destinationsIndexPath)}
        />

        {availability === 'error' || availability === 'offline' ? (
          <CatalogUnavailable error={error} onRetry={retry} />
        ) : (
          <>
            <ExploreSection
              title={t('explore.sections.highlights')}
              items={highlights.items}
              featuredIds={highlights.featuredIds}
              loading={loading}
              onSelectItem={onSelectItem}
              onSponsoredInfo={() => setSponsoredInfo(true)}
              renderFavorite={renderFavorite}
              priority
            />

            {sections.map(({ config, items: sectionItems, featuredIds }) => (
              <ExploreSection
                key={config.category}
                title={t(config.titleKey)}
                onSeeAll={() => goTo(config.route)}
                seeAllGender={config.seeAllGender}
                items={sectionItems}
                featuredIds={featuredIds}
                loading={loading}
                onSelectItem={onSelectItem}
                onSponsoredInfo={() => setSponsoredInfo(true)}
                renderFavorite={renderFavorite}
              />
            ))}
          </>
        )}

        {conditions}
      </div>
      <SponsoredInfoSheet open={sponsoredInfo} onOpenChange={setSponsoredInfo} />
    </>
  );
}
