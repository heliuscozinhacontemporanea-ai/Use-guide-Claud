import {
  type AnimationPlaybackControls,
  animate,
  type MotionValue,
  useMotionValue,
  useTransform,
} from 'motion/react';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { stackSheetProgress } from '../../motion/stackSheetProgress';
import { FADE, SPRING } from '../../motion/tokens';

interface StackSheetMotionOptions {
  isOpen: boolean;
  height: number;
  reduced: boolean;
  /** Há outra folha aberta além desta (ex.: a que abriu no lugar dela). */
  othersOpen: boolean;
  /** Velocidade do dedo no arraste que fechou a folha; lida e apagada a cada movimento. */
  releaseVelocity: RefObject<number | undefined>;
  /** A folha terminou de sair e pode ser desmontada. */
  onExited: () => void;
}

interface StackSheetMotion {
  y: MotionValue<number>;
  opacity: MotionValue<number>;
  /** "Reduzir movimento": deslocamento da folha enquanto o dedo arrasta. */
  dragY: MotionValue<number>;
}

const SETTLED = 0.999;

/**
 * Movimento da folha em pilha (DESIGN.md §9.1, D33). Sozinha, a folha segue `stackSheetProgress`, o
 * mesmo valor que faz o app atrás virar cartão. Quando uma folha dá lugar a outra (um aviso da central
 * leva a uma tela do Perfil, o ingresso recebido leva a Ingressos), o fundo já é cartão e continua
 * cartão: a que sai desce e a que entra sobe, cada uma no próprio valor. Num valor só, a animação da
 * que entra interromperia a da que sai, e esta ficaria montada por baixo, ainda recebendo teclas.
 */
export function useStackSheetMotion({
  isOpen,
  height,
  reduced,
  othersOpen,
  releaseVelocity,
  onExited,
}: StackSheetMotionOptions): StackSheetMotion {
  const dragY = useMotionValue(0);
  // Montada com o fundo já como cartão: outra folha estava aberta, e esta entra no próprio valor.
  const [startsOwn] = useState(() => stackSheetProgress.get() > 0);
  const own = useRef(startsOwn);
  const ownY = useMotionValue(startsOwn ? height : 0);
  const ownFade = useMotionValue(startsOwn ? 0 : 1);
  const live = useRef({ reduced, height });
  live.current = { reduced, height };
  const exited = useRef(onExited);
  exited.current = onExited;

  const y = useTransform([stackSheetProgress, dragY, ownY], ([p = 0, d = 0, o = 0]: number[]) => {
    if (live.current.reduced) return d;
    return own.current ? o : (1 - p) * live.current.height;
  });
  const opacity = useTransform([stackSheetProgress, ownFade], ([p = 0, f = 1]: number[]) => {
    if (!live.current.reduced) return 1;
    return own.current ? f : p;
  });

  useEffect(() => {
    const velocity = releaseVelocity.current;
    releaseVelocity.current = undefined;
    const transition = reduced ? FADE : { ...SPRING, velocity };
    const runs: AnimationPlaybackControls[] = [];
    const stops: Array<() => void> = [];
    const moveOwn = (shown: boolean) =>
      reduced
        ? animate(ownFade, shown ? 1 : 0, FADE)
        : animate(ownY, shown ? 0 : live.current.height, transition);

    if (isOpen) {
      runs.push(animate(stackSheetProgress, 1, transition));
      if (own.current) {
        const entering = moveOwn(true);
        runs.push(entering);
        // Volta a seguir o valor comum quando os dois chegam: o arraste para fechar move esse valor.
        void entering.then(() => {
          const settle = () => {
            if (stackSheetProgress.get() < SETTLED) return false;
            own.current = false;
            return true;
          };
          if (settle()) return;
          const stop = stackSheetProgress.on('change', () => {
            if (settle()) stop();
          });
          stops.push(stop);
        });
      }
    } else if (othersOpen || own.current) {
      if (!own.current) {
        // Sai de onde está agora (pode estar no meio da descida que a outra folha interrompeu).
        ownY.set((1 - stackSheetProgress.get()) * live.current.height);
        ownFade.set(stackSheetProgress.get());
        own.current = true;
      }
      if (!othersOpen) runs.push(animate(stackSheetProgress, 0, transition));
      const leaving = moveOwn(false);
      runs.push(leaving);
      void leaving.then(() => exited.current());
    } else {
      const leaving = animate(stackSheetProgress, 0, transition);
      runs.push(leaving);
      void leaving.then(() => exited.current());
    }
    return () => {
      for (const run of runs) run.stop();
      for (const stop of stops) stop();
    };
  }, [isOpen, othersOpen, reduced, ownY, ownFade, releaseVelocity]);

  return { y, opacity, dragY };
}
