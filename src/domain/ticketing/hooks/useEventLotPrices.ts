import { useEffect, useState } from 'react';
import { useEventOccurrences } from '../../events';
import { listManagementTicketTypesUseCase } from '../application/usecases/listManagementTicketTypesUseCase';

/** Evento semanal repete os mesmos lotes: as primeiras datas bastam, e o servidor confere todas. */
const MAX_DATES = 12;

export interface EventLotPrice {
  id: string;
  name: string;
  priceMinor: number;
}

/** Lotes pagos do evento, um de cada nome e preço, para mostrar quanto o parceiro recebe (D57). */
export function useEventLotPrices(eventListingId: string): EventLotPrice[] {
  const { occurrences } = useEventOccurrences(eventListingId);
  const [prices, setPrices] = useState<EventLotPrice[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all(
      occurrences.slice(0, MAX_DATES).map(({ id }) => listManagementTicketTypesUseCase(id))
    )
      .then((lots) => {
        const paid = lots.flat().filter((lot) => lot.status !== 'archived' && lot.priceMinor > 0);
        const unique = new Map(paid.map((lot) => [`${lot.name}|${lot.priceMinor}`, lot]));
        if (active) {
          setPrices(
            [...unique.values()].map(({ id, name, priceMinor }) => ({ id, name, priceMinor }))
          );
        }
      })
      // Sem os lotes a escolha continua valendo; só a lista de valores não aparece.
      .catch(() => active && setPrices([]));
    return () => {
      active = false;
    };
  }, [occurrences]);

  return prices;
}
