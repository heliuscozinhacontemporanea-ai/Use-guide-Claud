import { motion, useMotionValueEvent, useTransform } from 'motion/react';
import { useState } from 'react';
import { Z_INDEX } from '../../../../shared/constants/zIndex';
import { PULL_REFRESH_THRESHOLD, type PullToRefresh } from '../../hooks/usePullToRefresh';

const RING_RADIUS = 13;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/**
 * Círculo do puxar para atualizar: aparece com o puxão, desce na metade da velocidade do conteúdo e
 * o anel se completa no limite. Segue os mesmos valores do conteúdo, então volta junto com ele.
 */
export function PullRefreshIndicator({ pull, progress }: PullToRefresh) {
  const opacity = useTransform(pull, [20, 56], [0, 1]);
  const y = useTransform(pull, (value) => 54 + value * 0.45);
  const scale = useTransform(pull, [0, PULL_REFRESH_THRESHOLD], [0.5, 1]);
  const dashOffset = useTransform(progress, (value) => RING_LENGTH * (1 - value));
  const [ready, setReady] = useState(false);
  useMotionValueEvent(progress, 'change', (value) => setReady(value >= 1));

  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-[env(safe-area-inset-top)] flex justify-center pointer-events-none select-none"
      style={{ zIndex: Z_INDEX.toast, opacity, y }}
    >
      <motion.div
        className="size-11 rounded-full bg-surface-solid border border-line flex items-center justify-center"
        style={{ scale }}
      >
        <svg className="size-8 -rotate-90" viewBox="0 0 36 36">
          <circle
            cx="18"
            cy="18"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="2.5"
            className="stroke-line"
          />
          <motion.circle
            cx="18"
            cy="18"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            style={{ strokeDashoffset: dashOffset }}
            className={ready ? 'stroke-accent' : 'stroke-ink-subtle'}
          />
        </svg>
      </motion.div>
    </motion.div>
  );
}
