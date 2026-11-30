import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

interface ScrollContainerState {
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  isScrolled: boolean;
  /** O título grande da tela já passou por baixo do topo (D37). */
  isPastTitle: boolean;
  /** Onde a rolagem de outro caminho parou (a tela de trás no arraste de voltar, P18). */
  savedScrollTop: (pathname: string) => number;
}

// Altura do título grande (`ScreenTitle`): passou dela, o nome aparece no meio da barra.
const TITLE_SCROLL_PX = 40;

/** Rolou mais que isso: o conteúdo passa por baixo do topo, que vira barra com vidro. */
export const SCROLLED_PX = 10;

/**
 * Guarda e restaura a altura da rolagem por rota e avisa o cabeçalho quando a página rolou.
 * Espera os itens assíncronos montarem antes de aplicar a posição salva, conferindo a cada quadro.
 */
export function useScrollContainer(pathname: string): ScrollContainerState {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollPositions = useRef<Record<string, number>>({});
  const lastPathname = useRef(pathname);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isPastTitle, setIsPastTitle] = useState(false);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    if (lastPathname.current !== pathname) {
      scrollPositions.current[lastPathname.current] = container.scrollTop;
    }

    const savedPosition = scrollPositions.current[pathname] || 0;

    // A cada quadro, até os itens assíncronos deixarem a página alta o bastante (no máximo ~1,5 s).
    let frames = 0;
    let frame = 0;
    const restore = () => {
      const currentMaxScroll = container.scrollHeight - container.clientHeight;
      if (currentMaxScroll >= savedPosition || frames >= 90) {
        container.scrollTo({ top: Math.min(savedPosition, currentMaxScroll), behavior: 'auto' });
        return;
      }
      frames++;
      frame = requestAnimationFrame(restore);
    };
    restore();

    lastPathname.current = pathname;

    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      setIsScrolled(container.scrollTop > SCROLLED_PX);
      setIsPastTitle(container.scrollTop > TITLE_SCROLL_PX);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const savedScrollTop = useCallback((path: string) => scrollPositions.current[path] ?? 0, []);

  return { scrollContainerRef, isScrolled, isPastTitle, savedScrollTop };
}
