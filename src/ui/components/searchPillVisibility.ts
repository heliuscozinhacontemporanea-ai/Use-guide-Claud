import { createContext } from 'react';

/**
 * A busca em pílula avisa se está à vista abaixo do topo principal (DESIGN.md §8, opção B de
 * 2026-11-30): enquanto está, o topo não repete a lupa. Montado em `src/app`.
 */
export const SearchPillVisibilityContext = createContext<(visible: boolean) => void>(
  () => undefined
);

/** Altura do topo principal abaixo da área segura (`h-16` do `Header`). */
export const MAIN_HEADER_HEIGHT_PX = 64;
