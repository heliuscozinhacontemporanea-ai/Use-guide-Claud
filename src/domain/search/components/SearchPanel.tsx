import { Search, Star } from 'lucide-react';
import { type ReactNode, useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { capitalizeFirst, optimizeImage } from '../../../shared/utils/formatters';
import { FilterPills } from '../../../ui/components/FilterPills';
import {
  DESTINATIONS,
  type Destination,
  destinationBySlug,
  destinationPhoto,
  type GuideItem,
  isInDestination,
  isListingSealVisible,
  useGuideCatalog,
} from '../../guide';
import { matchDestinations, searchListings, suggestionTerms } from '../utils/searchCatalog';
import { SearchField } from './SearchField';
import { SearchRow } from './SearchRow';

const ALL = 'all';

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-2">
      <h3 id={id} className="text-title font-semibold text-ink">
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Conteúdo da busca (print d23): campo, destino, e busca vazia, resultados ou "nada encontrado". */
export function SearchPanel({
  query,
  onQueryChange,
  destinationSlug,
  onDestinationChange,
  onSelectItem,
  onOpenDestination,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  destinationSlug: string | null;
  onDestinationChange: (slug: string | null) => void;
  onSelectItem: (item: GuideItem) => void;
  onOpenDestination: (slug: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const { items, events, destinationPhotos } = useGuideCatalog();
  const listings = useMemo(() => [...items, ...events], [items, events]);
  const destination = destinationBySlug(destinationSlug);
  const searching = query.trim().length > 0;
  const destinations = searching ? matchDestinations(query) : DESTINATIONS;
  const results = useMemo(
    () => searchListings(listings, query, destination),
    [listings, query, destination]
  );
  const suggestions = useMemo(() => suggestionTerms(listings), [listings]);
  const ratingFormat = useMemo(
    () =>
      new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    [i18n.language]
  );

  const placeOf = (item: GuideItem) =>
    DESTINATIONS.find((candidate) => isInDestination(item, candidate))?.name ?? item.location;
  const tagline = (place: Destination) => t(`explore.destinations.${place.textKey}.tagline`);
  const rated = (item: GuideItem) =>
    typeof item.rating === 'number' && item.rating > 0 && (item.reviewCount ?? 0) > 0;

  return (
    <div className="space-y-5 pb-8">
      <SearchField value={query} onChange={onQueryChange} />
      <div className="-mx-4">
        <FilterPills
          options={[
            { value: ALL, label: t('explore.context.all') },
            ...DESTINATIONS.map((place) => ({ value: place.slug, label: place.name })),
          ]}
          value={destinationSlug ?? ALL}
          onChange={(value) => onDestinationChange(value === ALL ? null : value)}
          label={t('search.destinationFilter')}
        />
      </div>
      <p className="sr-only" aria-live="polite">
        {searching ? t('search.results', { count: destinations.length + results.length }) : ''}
      </p>

      {destinations.length > 0 && (
        <Section title={t('search.destinations')}>
          <ul>
            {destinations.map((place) => (
              <SearchRow
                key={place.slug}
                photo={destinationPhoto(place, destinationPhotos)}
                title={place.name}
                meta={
                  searching
                    ? t('search.destinationMeta', { tagline: tagline(place) })
                    : tagline(place)
                }
                onSelect={() => onOpenDestination(place.slug)}
              />
            ))}
          </ul>
        </Section>
      )}

      {searching && results.length > 0 && (
        <Section title={t('search.listings')}>
          <ul>
            {results.map((item) => (
              <SearchRow
                key={`${item.category}-${item.id}`}
                photo={optimizeImage(item.image, 112)}
                title={item.name}
                sealed={isListingSealVisible(item)}
                meta={
                  <>
                    {capitalizeFirst(t(`listingDetail.typeLabel.${item.category}`), i18n.language)}
                    {' · '}
                    {placeOf(item)}
                    {rated(item) && (
                      <>
                        {' · '}
                        <Star
                          size={13}
                          fill="currentColor"
                          aria-hidden="true"
                          className="shrink-0 text-amber-400"
                        />
                        <span className="tabular-nums">
                          {ratingFormat.format(item.rating ?? 0)} ({item.reviewCount})
                        </span>
                      </>
                    )}
                  </>
                }
                note={rated(item) ? undefined : t('explore.card.newListing')}
                onSelect={() => onSelectItem(item)}
              />
            ))}
          </ul>
        </Section>
      )}

      {searching && results.length === 0 && destinations.length === 0 && (
        <div className="flex flex-col items-center text-center gap-2 pt-12 px-4">
          <Search size={32} aria-hidden="true" className="text-ink-muted mb-2" />
          <p className="text-title font-semibold text-ink">
            {destination
              ? t('search.noResultsIn', { name: destination.name, context: destination.textKey })
              : t('search.noResults')}
          </p>
          <p className="text-meta text-ink-muted">
            {destination ? t('search.noResultsHintIn') : t('search.noResultsHint')}
          </p>
          {destination && (
            <button
              type="button"
              onClick={() => onDestinationChange(null)}
              className="press mt-3 inline-flex items-center min-h-11 px-4 rounded-full bg-surface border border-line text-control font-semibold text-ink focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
            >
              {t('search.searchEverywhere')}
            </button>
          )}
        </div>
      )}

      {!searching && suggestions.length > 0 && (
        <Section title={t('search.suggestions')}>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onQueryChange(term)}
                className="press inline-flex items-center min-h-11 px-4 rounded-full bg-surface border border-line text-control text-ink focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
              >
                {term}
              </button>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
