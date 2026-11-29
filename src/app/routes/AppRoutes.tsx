import { type ReactNode, Suspense } from 'react';
import { Route, Routes, type Location, useParams } from 'react-router-dom';
import { LiveConditions, NowConditionsCard } from '../../domain/climawind';
import type { GuideItem } from '../../domain/guide';
import { DestinationView } from '../../domain/guide/components/destinations/DestinationView';
import { ExploreView } from '../../domain/guide/components/ExploreView';
import { GridView } from '../../domain/guide/components/GridView';
import { TabListView } from '../../domain/guide/components/TabListView';
import { tabOfRoute } from '../../shared/constants/navigation';
import { renderCardFavorite } from '../compositions/CardFavorite';
import { ACCOUNT_ACTION_PATH } from '../../shared/constants/accountActionPath';
import {
  DESTINATION_BASE_PATHS,
  LOCALIZED_ROUTES,
  type RouteKey,
  SUPPORTED_LOCALES,
} from '../../shared/i18n';
import { NotFoundView } from '../../ui/components/NotFoundView';
import { ScreenFallback } from '../../ui/lazy/DelayedFallback';
import { PageLayout } from '../../ui/layouts/PageLayout';
import {
  AccountActionPage,
  AdminPanelComposition,
  CheckoutResultComposition,
} from '../lazy/screens';

interface AppRoutesProps {
  location: Location;
  onSelectItem: (item: GuideItem) => void;
  onOpenSearch: () => void;
}

/** Uma <Route> por chave e idioma, geradas do mapa único de URLs (decisão D6). */
export function AppRoutes({ location, onSelectItem, onOpenSearch }: AppRoutesProps) {
  const renderRoute = (routeKey: RouteKey): ReactNode => {
    if (routeKey === 'explore') {
      return (
        <PageLayout>
          <ExploreView
            onSelectItem={onSelectItem}
            onOpenSearch={onOpenSearch}
            renderFavorite={renderCardFavorite}
            conditions={<LiveConditions />}
          />
        </PageLayout>
      );
    }
    const tab = tabOfRoute(routeKey);
    if (tab === 'experiences' || tab === 'services') {
      return (
        <PageLayout>
          <TabListView
            tab={tab}
            routeKey={routeKey}
            onSelectItem={onSelectItem}
            renderFavorite={renderCardFavorite}
          />
        </PageLayout>
      );
    }
    return (
      <PageLayout>
        <GridView category="tips" onSelectItem={onSelectItem} renderFavorite={renderCardFavorite} />
      </PageLayout>
    );
  };

  return (
    <Routes location={location}>
      {(Object.keys(LOCALIZED_ROUTES) as RouteKey[]).flatMap((routeKey) =>
        SUPPORTED_LOCALES.map((locale) => (
          <Route
            key={`${routeKey}-${locale}`}
            path={LOCALIZED_ROUTES[routeKey][locale]}
            element={renderRoute(routeKey)}
          />
        ))
      )}
      {SUPPORTED_LOCALES.map((locale) => (
        <Route
          key={`destination-${locale}`}
          path={`${DESTINATION_BASE_PATHS[locale]}/:slug`}
          element={
            <PageLayout>
              <DestinationRoute onSelectItem={onSelectItem} />
            </PageLayout>
          }
        />
      ))}
      <Route path="/checkout/result" element={onDemand(<CheckoutResultComposition />)} />
      <Route path="/admin" element={onDemand(<AdminPanelComposition />)} />
      <Route path={ACCOUNT_ACTION_PATH} element={onDemand(<AccountActionPage />)} />
      <Route path="*" element={<NotFoundView />} />
    </Routes>
  );
}

/** Página do destino (D37): vento do domínio climawind e ♡ do favorites entram por aqui. */
function DestinationRoute({ onSelectItem }: { onSelectItem: (item: GuideItem) => void }) {
  const { slug = '' } = useParams();
  return (
    <DestinationView
      slug={slug}
      onSelectItem={onSelectItem}
      renderFavorite={renderCardFavorite}
      renderNow={(place) => <NowConditionsCard placeName={place.name} placeKey={place.key} />}
    />
  );
}

/** Página baixada sob demanda (DESIGN.md P11). */
function onDemand(page: ReactNode) {
  return <Suspense fallback={<ScreenFallback />}>{page}</Suspense>;
}
