import { animate, type MotionValue, useMotionValue, useReducedMotion } from 'motion/react';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useStackGestures } from '../../ui/layouts/stack/useStackGestures';
import { FADE, PAGE_BACK_FRACTION, PAGE_BACK_VELOCITY, SPRING } from '../../ui/motion/tokens';

export type SwipeBackPhase = 'idle' | 'dragging' | 'leaving';

export interface SwipeBack {
  /** 0: a página no lugar; 1: fora da tela, à direita. */
  offset: MotionValue<number>;
  /** "Reduzir movimento": a página esmaece ao sair, em vez de deslizar. */
  fade: MotionValue<number>;
  phase: SwipeBackPhase;
  /** O `<` do topo: o mesmo movimento do arraste, do começo (DESIGN.md §9.1, "Voltar"). */
  back: () => void;
}

/**
 * Voltar de uma página aberta dentro da aba (DESIGN.md P18): a página segue o dedo da esquerda para a
 * direita, de qualquer ponto menos em cima de botão ou carrossel; passada a metade, ou num arraste
 * rápido, ela sai e o app volta. Os ouvintes ficam na área de rolagem, que não troca entre páginas.
 */
export function useSwipeBack({
  scrollerRef,
  enabled,
  onLeave,
}: {
  scrollerRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  /** A página já saiu da tela: troca o endereço. */
  onLeave: () => void;
}): SwipeBack {
  const reduced = useReducedMotion();
  const location = useLocation();
  const offset = useMotionValue(0);
  const fade = useMotionValue(1);
  const [phase, setPhase] = useState<SwipeBackPhase>('idle');
  const leftFrom = useRef<string | null>(null);
  const latest = useRef({ onLeave, locationKey: location.key });
  latest.current = { onLeave, locationKey: location.key };

  const width = () => scrollerRef.current?.clientWidth || window.innerWidth;

  const leave = useCallback(
    (velocity: number) => {
      setPhase('leaving');
      const done = () => {
        leftFrom.current = latest.current.locationKey;
        latest.current.onLeave();
      };
      if (reduced) void animate(fade, 0, FADE).then(done);
      else void animate(offset, 1, { ...SPRING, velocity }).then(done);
    },
    [reduced, fade, offset]
  );

  // O endereço mudou: a nova página já está no lugar da tela de trás. Dois quadros depois (a página que
  // saiu já foi desmontada), tudo volta ao repouso e a tela de trás some.
  useEffect(() => {
    if (leftFrom.current === null || leftFrom.current === location.key) return;
    leftFrom.current = null;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        offset.set(0);
        fade.set(1);
        setPhase('idle');
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [location.key, offset, fade]);

  useStackGestures(
    scrollerRef,
    {
      enabled: enabled && phase !== 'leaving',
      sheet: false,
      canGoBack: true,
      getScroller: () => scrollerRef.current,
    },
    {
      onSheetDrag: () => undefined,
      onSheetRelease: () => undefined,
      onPageDragStart: () => setPhase('dragging'),
      onPageDrag: (dx) => offset.set(Math.min(1, dx / width())),
      onPageRelease: (dx, vx) => {
        if (dx > width() * PAGE_BACK_FRACTION || vx > PAGE_BACK_VELOCITY) {
          leave(vx / width());
          return;
        }
        const settle = reduced ? FADE : { ...SPRING, velocity: -vx / width() };
        void animate(offset, 0, settle).then(() => setPhase('idle'));
      },
    }
  );

  return { offset, fade, phase, back: () => leave(0) };
}
