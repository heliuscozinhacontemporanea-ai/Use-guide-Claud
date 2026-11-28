import { create } from 'zustand';
import { readDeviceJson, writeDeviceJson } from '../adapters/deviceStorageAdapter';

const KEY = 'useguide.destination';

interface DestinationContextState {
  /** Destino das abas Experiências e Serviços; `null` é "Todos os destinos" (D37 item 8). */
  slug: string | null;
  setSlug: (slug: string | null) => void;
}

/** O destino escolhido fica no aparelho, como conveniência de quem navega. */
export const useDestinationContextStore = create<DestinationContextState>((set) => ({
  slug: readDeviceJson<string>(KEY),
  setSlug: (slug) => {
    writeDeviceJson(KEY, slug);
    set({ slug });
  },
}));
