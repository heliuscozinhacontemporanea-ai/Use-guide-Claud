import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { BOTTOM_NAV_CLEARANCE } from '../../../../shared/constants/bottomNav';
import { useLocalizedRouting } from '../../../../shared/hooks/useLocalizedRouting';
import { DESTINATIONS } from '../../data/destinations';
import { useGuideCatalog } from '../../hooks/useGuideCatalog';
import { DestinationCard } from './DestinationCard';
import { destinationPhoto } from './destinationPhoto';

/**
 * Lista dos destinos ("Ver todos" da Explorar, D37): todos os destinos da curadoria, na ordem da
 * vitrine. O título grande "Destinos" vem do topo principal, como nas abas.
 */
export function DestinationsIndexView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { destinationPathFor } = useLocalizedRouting();
  const { destinationPhotos } = useGuideCatalog();
  return (
    <div className="px-4 space-y-4" style={{ paddingBottom: BOTTOM_NAV_CLEARANCE }}>
      <p className="text-body text-ink-muted">{t('explore.destinations.indexHint')}</p>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {DESTINATIONS.map((destination, index) => (
          <li key={destination.slug}>
            <DestinationCard
              destination={destination}
              photo={destinationPhoto(destination, destinationPhotos)}
              size="wide"
              eager={index < 2}
              onOpen={() => navigate(destinationPathFor(destination.slug))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
