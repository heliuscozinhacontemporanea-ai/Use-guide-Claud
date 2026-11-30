import { useDestinationContextStore } from '../stores/destinationContextStore';

/** Destino escolhido nas abas Experiências e Serviços (D37 item 8); `null` é "Todos os destinos". */
export function useChosenDestinationSlug(): string | null {
  return useDestinationContextStore((state) => state.slug);
}
