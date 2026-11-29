import { useTranslation } from 'react-i18next';
import { DESTINATIONS } from '../../data/destinations';
import { SectionTitle } from '../SectionTitle';
import { DestinationCard } from './DestinationCard';
import { destinationPhoto } from './destinationPhoto';

/** "Destinos" na Explorar (D37 item 5): curadoria do Use Guide, com foto, nome e uma linha. */
export function DestinationsRail({
  photos,
  onOpen,
  onSeeAll,
}: {
  photos: Readonly<Record<string, string>>;
  onOpen: (slug: string) => void;
  /** "Ver todos" abre a lista dos destinos (prancha d12-a). */
  onSeeAll: () => void;
}) {
  const { t } = useTranslation();
  return (
    <section className="space-y-2">
      <SectionTitle title={t('explore.destinations.title')} onSeeAll={onSeeAll} />
      <ul className="px-4 flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-4">
        {DESTINATIONS.map((destination, index) => (
          <li key={destination.slug} className="shrink-0 snap-start">
            <DestinationCard
              destination={destination}
              photo={destinationPhoto(destination, photos)}
              size="rail"
              eager={index < 3}
              onOpen={() => onOpen(destination.slug)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
