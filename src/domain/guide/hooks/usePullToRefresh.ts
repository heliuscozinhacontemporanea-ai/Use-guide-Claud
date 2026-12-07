import {
  type AnimationPlaybackControls,
  animate,
  type MotionValue,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { type RefObject, useEffect, useRef } from 'react';
import { useStackGestures } from '../../../ui/layouts/stack/useStackGestures';
import { FADE, SPRING } from '../../../ui/motion/tokens';

/** O anel se completa com 76 px de puxão; soltar daí em diante recarrega a página. */
export const PULL_REFRESH_THRESHOLD = 76;
/** O conteúdo anda 42% do que o dedo anda, até 120 px. */
const PULL_RESISTANCE = 0.42;
const PULL_MAX = 120;
/**
 * Teto da velocidade herdada, em px/s do conteúdo: acima do arraste mais rápido de um dedo (~4.500 px/s,
 * ou ~1.900 px/s no conteúdo); só corta leituras com tempo quase zero entre dois eventos.
 */
const MAX_RELEASE_VELOCITY = 2500;
/** A página recarrega com o conteúdo já voltando, para o indicador não sumir de uma vez. */
const RELOAD_DELAY_MS = 150;

export interface PullToRefresh {
  /** Quanto o conteúdo desceu, em px. */
  pull: MotionValue<number>;
  /** Anel do indicador, de 0 a 1: segue o dedo e fica parado depois de soltar. */
  progress: MotionValue<number>;
}

function scrollParent(element: HTMLElement | null): HTMLElement | null {
  for (let node = element?.parentElement ?? null; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
  }
  return null;
}

function reloadPage() {
  window.location.reload();
}

/**
 * Puxar para atualizar (DESIGN.md P20): com a rolagem no topo, o conteúdo desce com resistência e,
 * ao soltar, volta com a mola padrão herdando a velocidade do dedo; tocar de novo segura o conteúdo
 * onde está. Passado o limite, recarrega a página. Com "reduzir movimento", volta em 150 ms.
 */
export function usePullToRefresh(
  contentRef: RefObject<HTMLElement | null>,
  onRefresh: () => void = reloadPage
): PullToRefresh {
  const reduced = useReducedMotion();
  const pull = useMotionValue(0);
  const progress = useMotionValue(0);
  const settling = useRef<AnimationPlaybackControls | null>(null);
  const dragFrom = useRef<number | null>(null);
  const live = useRef({ reduced, onRefresh });
  live.current = { reduced, onRefresh };

  const engine = useRef({
    hold() {
      const controls = settling.current;
      settling.current = null;
      controls?.stop();
    },
    settle(velocity: number) {
      engine.current.hold();
      let unsubscribe = () => {};
      const controls = animate(pull, 0, live.current.reduced ? FADE : { ...SPRING, velocity });
      const finish = () => {
        unsubscribe();
        // Parada por um toque: o conteúdo fica onde o dedo o segurou.
        if (settling.current !== controls) return;
        settling.current = null;
        controls.stop();
        pull.set(0);
        progress.set(0);
      };
      settling.current = controls;
      // Num arraste rápido para cima a mola passaria do zero, e o conteúdo subiria além do lugar.
      unsubscribe = pull.on('change', (value) => {
        if (value <= 0) finish();
      });
      void controls.then(finish);
    },
  });

  useStackGestures(
    contentRef,
    {
      enabled: true,
      sheet: true,
      canGoBack: false,
      getScroller: () => scrollParent(contentRef.current),
    },
    {
      onSheetDrag: (dy) => {
        if (dragFrom.current === null) {
          engine.current.hold();
          dragFrom.current = pull.get();
          // Com o mouse, o arraste selecionaria o texto por onde passa.
          window.getSelection()?.removeAllRanges();
        }
        const next = Math.min(PULL_MAX, Math.max(0, dragFrom.current + dy * PULL_RESISTANCE));
        pull.set(next);
        progress.set(Math.min(next / PULL_REFRESH_THRESHOLD, 1));
      },
      onSheetRelease: (_dy, velocityY) => {
        dragFrom.current = null;
        const distance = pull.get();
        if (distance >= PULL_REFRESH_THRESHOLD) {
          window.setTimeout(() => live.current.onRefresh(), RELOAD_DELAY_MS);
        }
        // No limite de 120 px o conteúdo já não acompanha o dedo: não herda velocidade.
        const velocity = distance >= PULL_MAX ? 0 : velocityY * PULL_RESISTANCE;
        engine.current.settle(
          Math.max(-MAX_RELEASE_VELOCITY, Math.min(MAX_RELEASE_VELOCITY, velocity))
        );
      },
      onPageDragStart: () => undefined,
      onPageDrag: () => undefined,
      onPageRelease: () => undefined,
    }
  );

  // Tocar segura o conteúdo; soltar sem arrastar deixa a mola terminar.
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const onPress = () => engine.current.hold();
    const onLift = () => {
      if (dragFrom.current === null && settling.current === null && pull.get() > 0) {
        engine.current.settle(0);
      }
    };
    // O toque chega pelos eventos de toque; os de ponteiro ficam para o mouse.
    const onPointerPress = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') onPress();
    };
    const onPointerLift = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') onLift();
    };
    content.addEventListener('touchstart', onPress, { passive: true });
    content.addEventListener('touchend', onLift);
    content.addEventListener('touchcancel', onLift);
    content.addEventListener('pointerdown', onPointerPress);
    window.addEventListener('pointerup', onPointerLift);
    return () => {
      content.removeEventListener('touchstart', onPress);
      content.removeEventListener('touchend', onLift);
      content.removeEventListener('touchcancel', onLift);
      content.removeEventListener('pointerdown', onPointerPress);
      window.removeEventListener('pointerup', onPointerLift);
    };
  }, [contentRef, pull]);

  return { pull, progress };
}
