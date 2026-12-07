import { motion, useMotionValueEvent, useTransform } from 'motion/react';
import { useState } from 'react';
import { Z_INDEX } from '../../../../shared/constants/zIndex';
import { FADE, PULL_REFRESH_THRESHOLD_PX } from '../../../../ui/motion/tokens';
import type { PullToRefresh } from '../../hooks/usePullToRefresh';

// Recorta o miolo do círculo: sobra um anel de ~6 px.
const RING_MASK = 'radial-gradient(circle, transparent 52%, black 53%)';
const RING_STYLE = { maskImage: RING_MASK, WebkitMaskImage: RING_MASK };
/** O anel surge entre 20 e 56 px de puxão, logo abaixo do topo (54 px), e desce na metade do conteúdo. */
const RING_FADE_IN_PX = [20, 56];
const RING_TOP_PX = 54;
const RING_FOLLOW = 0.45;

/**
 * Anel do puxar para atualizar: aparece com o puxão, cresce até o limite e fica verde quando soltar
 * recarrega. Segue os mesmos valores do conteúdo, então volta junto com ele.
 */
export function PullRefreshIndicator({ pull, progress }: PullToRefresh) {
  const opacity = useTransform(pull, RING_FADE_IN_PX, [0, 1]);
  const y = useTransform(pull, (value) => RING_TOP_PX + value * RING_FOLLOW);
  const scale = useTransform(pull, [0, PULL_REFRESH_THRESHOLD_PX], [0.5, 1]);
  const [ready, setReady] = useState(false);
  useMotionValueEvent(progress, 'change', (value) => setReady(value >= 1));

  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-[env(safe-area-inset-top)] flex justify-center pointer-events-none select-none"
      style={{ zIndex: Z_INDEX.toast, opacity, y }}
    >
      <motion.div className="relative size-11" style={{ scale, ...RING_STYLE }}>
        <motion.span
          data-ring="idle"
          className="absolute inset-0 rounded-full bg-line border border-line"
          initial={false}
          animate={{ opacity: ready ? 0 : 1 }}
          transition={FADE}
        />
        <motion.span
          data-ring="ready"
          className="absolute inset-0 rounded-full bg-accent-line border border-accent"
          initial={false}
          animate={{ opacity: ready ? 1 : 0 }}
          transition={FADE}
        />
      </motion.div>
    </motion.div>
  );
}
