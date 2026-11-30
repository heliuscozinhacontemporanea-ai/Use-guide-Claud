import { animate, type MotionValue, useMotionValue, useReducedMotion } from 'motion/react';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useStackGestures } from '../../ui/layouts/stack/useStackGestures';
import { FADE, PAGE_BACK_FRACTION, PAGE_BACK_VELOCITY, SPRING } from '../../ui/motion/tokens';

export type SwipeBackPhase = 'idle' | 'dragging' | 'leaving';

// Menos de 1 px da página à vista (ou fora do lugar) numa tela de celular.
const EDGE = 0.002;

/**
 * Anima até `to` e termina no quadro em que chega lá. Num arraste rápido, a mola passa do ponto e volta
 * devagar com a página já fora da tela; esperar ela parar segurava o topo quase 1 s no estado da página
 * que saiu (vídeo de 2026-11-30).
 */
function springTo(value: MotionValue<number>, to: 0 | 1, velocity: number): Promise<void> {
  return new Promise((resolve) => {
    const reached = (current: number) => (to === 1 ? current >= 1 - EDGE : current <= EDGE);
    const controls = animate(value, to, { ...SPRING, velocity });
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      unsubscribe();
      controls.stop();
      value.set(to);
      resolve();
    };
    const unsubscribe = value.on('change', (current) => {
      if (reached(current)) finish();
    });
    void controls.then(finish);
  });
}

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
      else void springTo(offset, 1, velocity).then(done);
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
        const settled = reduced ? animate(offset, 0, FADE) : springTo(offset, 0, -vx / width());
        void settled.then(() => setPhase('idle'));
      },
    }
  );

  return { offset, fade, phase, back: () => leave(0) };
}
