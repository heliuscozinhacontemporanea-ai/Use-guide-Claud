import { useTranslation } from 'react-i18next';
import { DESTINATIONS } from '../../data/destinations';
import { SectionTitle } from '../SectionTitle';
import { destinationPhoto } from './destinationPhoto';

/** "Destinos" na Explorar (D37 item 5): curadoria do Use Guide, com foto, nome e uma linha. */
export function DestinationsRail({
  photos,
  onOpen,
}: {
  photos: Readonly<Record<string, string>>;
  onOpen: (slug: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <section className="space-y-2">
      <SectionTitle title={t('explore.destinations.title')} />
      <ul className="px-4 flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-4">
        {DESTINATIONS.map((destination, index) => (
          <li key={destination.slug} className="shrink-0 snap-start">
            <button
              type="button"
              onClick={() => onOpen(destination.slug)}
              className="press relative block w-[150px] aspect-[3/4] overflow-hidden rounded-card bg-ink/[0.06] text-left select-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
            >
              <img
                src={destinationPhoto(destination, photos)}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
                loading={index < 3 ? 'eager' : 'lazy'}
                decoding="async"
              />
              {/* Fundo próprio sob o texto: legível em qualquer foto (≥ 4,5:1), sem escurecer a foto toda. */}
              <span className="absolute inset-x-0 bottom-0 px-3 py-2.5 bg-black/55">
                <span className="block text-title font-semibold text-on-fill">
                  {destination.name}
                </span>
                <span className="block text-caption text-on-fill/85 line-clamp-2">
                  {t(`explore.destinations.${destination.textKey}.tagline`)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
