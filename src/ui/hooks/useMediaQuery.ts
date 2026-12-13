import { useSyncExternalStore } from 'react';

/** Computador (`lg:` do Tailwind, DESIGN.md §12): trilho, barra de cima e tabelas. */
export const LG_MEDIA_QUERY = '(min-width: 1024px)';

/** Toque como forma principal de usar a tela (celular e tablet), não o tamanho dela. */
export const TOUCH_MEDIA_QUERY = '(pointer: coarse)';

/** `true` enquanto a media query casa; sem `matchMedia` (testes), `false`. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== 'function') return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
    () => false
  );
}
