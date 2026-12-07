import { useEffect } from 'react';
import { useConnection } from '../../../shared/hooks/useConnection';
import { useGuideCatalogStore } from '../stores/useGuideCatalogStore';
import { catalogAvailability } from '../utils/catalogAvailability';

export function useGuideCatalog() {
  const items = useGuideCatalogStore((state) => state.items);
  const events = useGuideCatalogStore((state) => state.events);
  const featured = useGuideCatalogStore((state) => state.featured);
  const destinationPhotos = useGuideCatalogStore((state) => state.destinationPhotos);
  const loading = useGuideCatalogStore((state) => state.loading);
  const error = useGuideCatalogStore((state) => state.error);
  const retry = useGuideCatalogStore((state) => state.retry);
  const { isActuallyOnline } = useConnection();

  useEffect(() => {
    const release = useGuideCatalogStore.getState().acquire();
    return release;
  }, []);

  return {
    items,
    events,
    featured,
    destinationPhotos,
    loading,
    error,
    retry,
    availability: catalogAvailability({ loading, error, online: isActuallyOnline }),
  };
}
