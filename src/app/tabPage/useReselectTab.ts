import { useReducedMotion } from 'motion/react';
import type { RefObject } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Tocar na aba ativa na raiz dela (P23): com anúncio aberto, fecha o anúncio; senão, sobe ao topo.
 * Com página aberta dentro da aba, o próprio link da barra leva à raiz (`BottomNav`).
 */
export function useReselectTab(scrollContainerRef: RefObject<HTMLElement | null>): () => void {
  const [searchParams, setSearchParams] = useSearchParams();
  const reduceMotion = useReducedMotion();
  return () => {
    if (searchParams.has('item')) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('item');
          next.delete('type');
          return next;
        },
        { replace: false }
      );
      return;
    }
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };
}
