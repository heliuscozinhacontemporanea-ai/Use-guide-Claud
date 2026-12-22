import { ChevronLeft } from 'lucide-react';
import { type MotionValue, motion, useReducedMotion, useTransform } from 'motion/react';
import { cn } from '../../../shared/utils/cn';
import { RECEDE_SHIFT } from '../../motion/tokens';
import type { StackAction, StackEntry } from './stackTypes';
import type { StackLayers } from './useStackTransition';

export const NAV_BAR_HEIGHT = 56;
/**
 * A barra tem altura fixa em px e o texto dela para de crescer em 22 px: com a letra do sistema grande,
 * o `<` e a ação continuam na barra e o título corta com reticências, como no iOS (o nome completo
 * continua no `<h2>` para o leitor de tela). O conteúdo das telas acompanha a letra (P17).
 */
const BAR_TEXT_SIZE = 'min(1.0625rem, 22px)';

interface StackNavBarProps {
  layers: StackLayers;
  progress: MotionValue<number>;
  /** "Reduzir movimento": a tela de cima segue o dedo sem deslizar sozinha. */
  dragX: MotionValue<number>;
  backLabel: string;
  onBack: () => void;
}

/**
 * Barra do topo fixa da folha (DESIGN.md §8, D33): o `<` fica parado na mesma altura em todas as telas;
 * o título centralizado e a ação da direita entram e saem junto com a página.
 */
export function StackNavBar(props: StackNavBarProps) {
  const { top, under } = props.layers;
  if (!top.navBar && !under?.navBar) return null;
  // A tela de baixo não tem barra (ex.: a raiz do painel, com o próprio topo): a barra entra e sai
  // inteira junto com a página de cima, como no iOS.
  const slides = Boolean(under && !under.navBar);
  return <Bar {...props} slides={slides} />;
}

function Bar({
  layers,
  progress,
  dragX,
  backLabel,
  onBack,
  slides,
}: StackNavBarProps & { slides: boolean }) {
  const { top, under } = layers;
  const reduced = useReducedMotion();
  const barX = useTransform(progress, (q) => (slides && !reduced ? `${(1 - q) * 100}%` : '0%'));
  return (
    <motion.div
      className="absolute inset-x-0 top-0 z-10 bg-app"
      style={{
        height: NAV_BAR_HEIGHT,
        x: slides && reduced ? dragX : barX,
        opacity: slides && reduced ? progress : 1,
      }}
    >
      <button
        type="button"
        // Sem repassar o evento: o voltar do painel recebe "quantas páginas" e, com o clique no lugar
        // do número, fechava todas e caía no Início (2026-11-30).
        onClick={() => onBack()}
        aria-label={backLabel}
        className="press absolute left-[8px] top-[6px] z-10 w-[44px] h-[44px] rounded-full flex items-center justify-center text-ink hover:bg-ink/[0.06] focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        <ChevronLeft size={24} strokeWidth={2.25} aria-hidden="true" />
      </button>
      {under?.navBar && <NavLayer entry={under} progress={progress} role="under" />}
      {under && !slides && <BarRecede progress={progress} dragX={dragX} />}
      {top.navBar && (
        <NavLayer entry={top} progress={progress} role={under && !slides ? 'top' : 'alone'} />
      )}
    </motion.div>
  );
}

/**
 * Véu `recede` só na parte da barra que pertence à tela de baixo (da borda esquerda até onde a tela de
 * cima começa), com a mesma intensidade do véu do conteúdo: a tela que entra não muda de cor.
 */
function BarRecede({
  progress,
  dragX,
}: {
  progress: MotionValue<number>;
  dragX: MotionValue<number>;
}) {
  const reduced = useReducedMotion();
  const width = useTransform([progress, dragX], ([q = 1, d = 0]: number[]) =>
    reduced ? `${d}px` : `${(1 - q) * 100}%`
  );
  const opacity = useTransform(progress, (q) => q);
  return (
    <motion.div
      aria-hidden="true"
      style={{ width, opacity }}
      className="pointer-events-none absolute inset-y-0 left-0 bg-recede"
    />
  );
}

function NavLayer({
  entry,
  progress,
  role,
}: {
  entry: StackEntry;
  progress: MotionValue<number>;
  role: 'top' | 'under' | 'alone';
}) {
  const reduced = useReducedMotion();
  const x = useTransform(progress, (q) => {
    if (reduced || role === 'alone') return '0%';
    return role === 'top' ? `${(1 - q) * 100}%` : `${-RECEDE_SHIFT * 100 * q}%`;
  });
  const opacity = useTransform(progress, (q) =>
    role === 'alone' ? 1 : role === 'top' ? q : 1 - q
  );
  return (
    // Título centralizado enquanto cabe; com uma ação em texto larga, ele cede o lugar e corta antes dela.
    <motion.div
      style={{ x, opacity, fontSize: BAR_TEXT_SIZE }}
      className="pointer-events-none absolute inset-0 px-[8px] grid grid-cols-[minmax(44px,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center gap-x-[8px] font-semibold leading-tight"
    >
      {entry.title && <h2 className="col-start-2 truncate text-ink">{entry.title}</h2>}
      <div className="col-start-3 min-w-[44px] flex justify-end">
        {entry.action && <NavAction action={entry.action} />}
      </div>
    </motion.div>
  );
}

const ACTION =
  'press pointer-events-auto h-[44px] min-w-[44px] rounded-full flex items-center justify-center hover:bg-ink/[0.06] focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none';

function NavAction({ action }: { action: StackAction }) {
  const Icon = action.icon;
  return (
    <button
      type="button"
      onClick={action.onClick}
      aria-label={Icon ? action.label : undefined}
      className={cn(ACTION, Icon ? 'text-ink' : 'px-2 whitespace-nowrap text-accent')}
    >
      {Icon ? <Icon size={24} aria-hidden="true" /> : action.label}
    </button>
  );
}
