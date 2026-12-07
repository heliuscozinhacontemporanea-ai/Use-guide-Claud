import { BedDouble, MapPinOff, PlaneLanding, Tickets, Utensils } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BOTTOM_NAV_CLEARANCE } from '../../../../shared/constants/bottomNav';
import { useLocalizedRouting } from '../../../../shared/hooks/useLocalizedRouting';
import type { RouteKey } from '../../../../shared/i18n';
import { MessagePage } from '../../../../ui/components/MessagePage';
import { OfflineNotice } from '../../../../ui/components/OfflineState';
import { TextButton } from '../../../../ui/components/TextButton';
import { destinationBySlug } from '../../data/destinations';
import { useGuideCatalog } from '../../hooks/useGuideCatalog';
import { useVisitSeed } from '../../hooks/useVisitSeed';
import { useDestinationContextStore } from '../../stores/destinationContextStore';
import { useTripAnswerStore } from '../../stores/tripAnswerStore';
import type { GuideItem } from '../../types/guide';
import { destinationCounts, scopeToDestination } from '../../utils/destinationListing';
import { byOrganicRank } from '../../utils/featuredOrdering';
import { orderTabListing } from '../../utils/tabListing';
import { formatTripRange } from '../../utils/tripDates';
import { listSeed, seededRandom } from '../../utils/visitRandom';
import { CatalogUnavailable } from '../explore/CatalogUnavailable';
import { ExploreSection } from '../explore/ExploreSection';
import { SectionTitle } from '../SectionTitle';
import { SponsoredInfoSheet } from '../SponsoredInfoSheet';
import { destinationPhoto } from './destinationPhoto';
import { TripQuestionSheet } from './TripQuestionSheet';

const RAIL_SIZE = 10;
const NO_PAID_SLOTS: ReadonlySet<string> = new Set();

interface DestinationViewProps {
  slug: string;
  onSelectItem: (item: GuideItem) => void;
  renderFavorite?: (item: GuideItem) => ReactNode;
  /** "Agora em {destino}" do clima; `key` escolhe a preposição ("no Preá"). */
  renderNow?: (place: { name: string; key: string }) => ReactNode;
}

/**
 * Página do destino (D37 itens 6 e 7, prancha d12-b): foto, "Agora em", "Sua viagem completa", as
 * experiências, os serviços e as dicas do lugar. Na primeira visita, a pergunta "Quando você vem?"
 * sobe por cima.
 */
export function DestinationView({
  slug,
  onSelectItem,
  renderFavorite,
  renderNow,
}: DestinationViewProps) {
  const { t, i18n } = useTranslation();
  const { goTo } = useLocalizedRouting();
  const destination = destinationBySlug(slug);
  const { items, events, featured, destinationPhotos, loading, error, retry, availability } =
    useGuideCatalog();
  const setContext = useDestinationContextStore((state) => state.setSlug);
  const tripAnswer = useTripAnswerStore((state) => state.answers[slug]);
  const answerTrip = useTripAnswerStore((state) => state.answer);
  const [askTrip, setAskTrip] = useState(false);
  const [sponsoredInfo, setSponsoredInfo] = useState(false);
  const visitSeed = useVisitSeed();

  // Só pergunta uma vez por destino; depois, a resposta fica no chip "Alterar".
  useEffect(() => {
    if (destination && !tripAnswer) setAskTrip(true);
  }, [destination, tripAnswer]);

  const lists = useMemo(() => {
    if (!destination) return null;
    const scopedItems = scopeToDestination(items, destination);
    const scopedEvents = scopeToDestination(events, destination);
    const rail = (routeKey: RouteKey) => {
      const ordered = orderTabListing(
        routeKey,
        scopedItems,
        scopedEvents,
        featured,
        seededRandom(listSeed(visitSeed, routeKey))
      );
      return { ...ordered, items: ordered.items.slice(0, RAIL_SIZE) };
    };
    return {
      counts: destinationCounts(items, events, destination),
      experiences: rail('experiences'),
      services: rail('services'),
      // Dicas não são vendidas: sem vaga paga, só a ordem por nota.
      tips: scopedItems
        .filter((item) => item.category === 'tips')
        .sort(byOrganicRank)
        .slice(0, RAIL_SIZE),
    };
  }, [destination, items, events, featured, visitSeed]);

  if (!destination || !lists) {
    return (
      <MessagePage
        icon={MapPinOff}
        title={t('explore.destination.notFound')}
        description={t('explore.destination.notFoundHint')}
        actionLabel={t('explore.destination.back')}
        onAction={() => goTo('explore')}
      />
    );
  }

  const openTab = (routeKey: RouteKey) => {
    setContext(destination.slug);
    goTo(routeKey);
  };
  // Sem o catálogo (carregando, erro ou sem internet), "Nenhuma hospedagem" seria falso.
  const countsKnown = !loading && !error;
  const tiles = [
    { icon: PlaneLanding, title: 'howToGetThere', count: 'transfers', route: 'transfers' },
    { icon: BedDouble, title: 'whereToStay', count: 'stays', route: 'stays' },
    { icon: Tickets, title: 'whatToDo', count: 'experiences', route: 'experiences' },
    { icon: Utensils, title: 'whereToEat', count: 'restaurants', route: 'restaurants' },
  ] as const;

  return (
    <div className="space-y-6" style={{ paddingBottom: BOTTOM_NAV_CLEARANCE }}>
      <header className="px-4 -mt-1">
        <p className="text-caption text-ink-muted">{t('explore.destination.kicker')}</p>
        <h1 className="text-display font-display font-bold tracking-tight text-ink">
          {destination.name}
        </h1>
      </header>

      <div className="px-4 space-y-3">
        {availability === 'stale' && <OfflineNotice message={t('explore.offline.stale')} />}
        <img
          src={destinationPhoto(destination, destinationPhotos)}
          alt=""
          fetchPriority="high"
          className="w-full aspect-[16/10] object-cover rounded-card bg-ink/[0.06]"
        />
        <p className="text-body text-ink-muted">
          {t(`explore.destinations.${destination.textKey}.description`)}
        </p>
        {tripAnswer && tripAnswer.kind !== 'looking' && (
          <div className="flex items-center justify-between gap-3 min-h-11">
            <span className="text-control font-semibold text-ink">
              {tripAnswer.kind === 'dates'
                ? t('explore.trip.datesChip', {
                    range: formatTripRange(tripAnswer.from, tripAnswer.to, i18n.language),
                  })
                : t('explore.trip.hereChip', {
                    name: destination.name,
                    context: destination.textKey,
                  })}
            </span>
            <TextButton tone="accent" onClick={() => setAskTrip(true)}>
              {t('explore.trip.change')}
            </TextButton>
          </div>
        )}
      </div>

      {renderNow?.({ name: destination.name, key: destination.textKey })}

      <section className="space-y-2">
        <SectionTitle title={t('explore.destination.tripTitle')} />
        <ul className="px-4 grid grid-cols-2 gap-2">
          {tiles.map(({ icon: Icon, title, count, route }) => (
            <li key={title}>
              <button
                type="button"
                onClick={() => openTab(route)}
                className="press w-full min-h-16 p-3 rounded-card bg-surface border border-line flex items-center gap-3 text-left focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
              >
                <span className="size-10 shrink-0 rounded-control bg-accent-soft text-accent flex items-center justify-center">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-control font-semibold text-ink">
                    {t(`explore.destination.${title}`)}
                  </span>
                  {countsKnown && (
                    <span className="block text-meta text-ink-muted tabular-nums">
                      {t(`explore.destination.${count}`, { count: lists.counts[count] })}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {availability === 'error' || availability === 'offline' ? (
        <CatalogUnavailable error={error} onRetry={retry} />
      ) : (
        <>
          <ExploreSection
            title={t('explore.destination.experiencesIn', {
              name: destination.name,
              context: destination.textKey,
            })}
            onSeeAll={() => openTab('experiences')}
            seeAllGender="female"
            items={lists.experiences.items}
            featuredIds={lists.experiences.featuredIds}
            loading={loading}
            onSelectItem={onSelectItem}
            onSponsoredInfo={() => setSponsoredInfo(true)}
            renderFavorite={renderFavorite}
          />
          <ExploreSection
            title={t('explore.destination.servicesIn', {
              name: destination.name,
              context: destination.textKey,
            })}
            onSeeAll={() => openTab('services')}
            items={lists.services.items}
            featuredIds={lists.services.featuredIds}
            loading={loading}
            onSelectItem={onSelectItem}
            onSponsoredInfo={() => setSponsoredInfo(true)}
            renderFavorite={renderFavorite}
          />
          <ExploreSection
            title={t('explore.destination.tipsIn', {
              name: destination.name,
              context: destination.textKey,
            })}
            onSeeAll={() => goTo('guide')}
            seeAllGender="female"
            items={lists.tips}
            featuredIds={NO_PAID_SLOTS}
            loading={loading}
            onSelectItem={onSelectItem}
            onSponsoredInfo={() => setSponsoredInfo(true)}
            renderFavorite={renderFavorite}
          />
        </>
      )}

      <TripQuestionSheet
        open={askTrip}
        onOpenChange={(open) => {
          setAskTrip(open);
          // Fechar sem responder conta como "só estou olhando": a pergunta não volta sozinha.
          if (!open && !useTripAnswerStore.getState().answers[destination.slug]) {
            answerTrip(destination.slug, { kind: 'looking' });
          }
        }}
        placeName={destination.name}
        placeKey={destination.textKey}
        current={tripAnswer}
        onAnswer={(answer) => answerTrip(destination.slug, answer)}
      />
      <SponsoredInfoSheet open={sponsoredInfo} onOpenChange={setSponsoredInfo} />
    </div>
  );
}
