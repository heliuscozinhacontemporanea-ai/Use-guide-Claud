import { type ReactNode, Suspense } from 'react';
import { Route, Routes, type Location, useParams } from 'react-router-dom';
import { NowConditionsCard } from '../../domain/climawind';
import { DESTINATIONS, type GuideItem } from '../../domain/guide';
import { DestinationsIndexView } from '../../domain/guide/components/destinations/DestinationsIndexView';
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

/** "Agora em" da Explorar: Jericoacoara, o primeiro destino da curadoria e o ponto da previsão regional. */
const REGIONAL_PLACE = DESTINATIONS[0] ?? { name: 'Jericoacoara', textKey: 'jericoacoara' };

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
            conditions={
              <NowConditionsCard
                placeName={REGIONAL_PLACE.name}
                placeKey={REGIONAL_PLACE.textKey}
              />
            }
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
          key={`destinations-${locale}`}
          path={DESTINATION_BASE_PATHS[locale]}
          element={
            <PageLayout>
              <DestinationsIndexView />
            </PageLayout>
          }
        />
      ))}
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
