import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import {
  memo,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '../../../shared/utils/cn';
import { stackSheetProgress } from '../../motion/stackSheetProgress';
import {
  FADE,
  OVERDRAG_RESISTANCE,
  PAGE_BACK_FRACTION,
  PAGE_BACK_VELOCITY,
  RECEDE_SHIFT,
  SHEET_CLOSE_FRACTION,
  SHEET_CLOSE_VELOCITY,
  SPRING,
} from '../../motion/tokens';
import { NAV_BAR_HEIGHT, StackNavBar } from './StackNavBar';
import { StackPageActionContext } from './stackPageAction';
import { createStackPageSettledStore, StackPageSettledContext } from './stackPageSettled';
import type { StackAction, StackEntry } from './stackTypes';
import { useStackGestures } from './useStackGestures';
import { useStackTransition } from './useStackTransition';

/** Folha que contém a pilha (Perfil): arrastar para baixo fecha a folha inteira. */
export interface StackSheetControl {
  height: number;
  /** "Reduzir movimento": deslocamento da folha enquanto o dedo arrasta. */
  dragY: MotionValue<number>;
  onDismissDrag: (velocity: number) => void;
}

interface StackPagesProps {
  /** Onde os gestos começam (a folha, ou a área da pilha de páginas). */
  containerRef: RefObject<HTMLDivElement | null>;
  entries: StackEntry[];
  backLabel: string;
  onBack: () => void;
  /** Sem folha (`PushStack`), só existe o gesto de voltar. */
  sheet?: StackSheetControl;
  /** A tela de cima terminou de sair (voltar): quem guarda o conteúdo dela pode soltá-lo. */
  onPopped?: () => void;
}

/**
 * Telas da pilha (na folha do Perfil ou no `PushStack`): a de cima, a de baixo durante a troca, a
 * barra fixa e os gestos (DESIGN.md P18).
 * Todas as telas da pilha ficam montadas (as de trás escondidas), como num app: voltar devolve a tela
 * com o estado e a rolagem de quando a pessoa saiu (P23).
 */
export function StackPages({
  containerRef,
  entries,
  backLabel,
  onBack,
  sheet,
  onPopped,
}: StackPagesProps) {
  const reduced = useReducedMotion();
  const { layers, progress, beginDrag, settle, rememberReleaseVelocity } = useStackTransition(
    entries,
    onPopped
  );
  const scroller = useRef<HTMLDivElement>(null);
  const dragX = useMotionValue(0);
  // Ações que as próprias páginas declaram (`useStackPageAction`), por tela.
  const [pageActions, setPageActions] = useState<Record<string, StackAction>>({});
  const setPageAction = useCallback((key: string, action: StackAction | null) => {
    setPageActions((current) => {
      if (!action && !(key in current)) return current;
      const next = { ...current };
      if (action) next[key] = action;
      else delete next[key];
      return next;
    });
  }, []);
  const width = () => containerRef.current?.offsetWidth || 1;

  useEffect(() => {
    if (!layers.under) dragX.set(0);
  }, [layers.under, dragX]);

  useStackGestures(
    containerRef,
    {
      enabled: true,
      sheet: Boolean(sheet),
      canGoBack: entries.length > 1,
      getScroller: () => scroller.current,
    },
    {
      onSheetDrag: (dy) => {
        if (!sheet) return;
        if (reduced) {
          sheet.dragY.set(Math.max(0, dy));
          return;
        }
        const p = 1 - dy / sheet.height;
        stackSheetProgress.set(p > 1 ? 1 + (p - 1) * OVERDRAG_RESISTANCE : p);
      },
      onSheetRelease: (dy, vy) => {
        if (!sheet) return;
        if (dy > sheet.height * SHEET_CLOSE_FRACTION || vy > SHEET_CLOSE_VELOCITY) {
          sheet.onDismissDrag(-vy / sheet.height);
        } else if (reduced) {
          void animate(sheet.dragY, 0, FADE);
        } else {
          void animate(stackSheetProgress, 1, { ...SPRING, velocity: -vy / sheet.height });
        }
      },
      onPageDragStart: beginDrag,
      onPageDrag: (dx) => {
        if (reduced) dragX.set(dx);
        else progress.set(Math.min(1, Math.max(0, 1 - dx / width())));
      },
      onPageRelease: (dx, vx) => {
        if (dx > width() * PAGE_BACK_FRACTION || vx > PAGE_BACK_VELOCITY) {
          rememberReleaseVelocity(-vx / width());
          onBack();
        } else if (reduced) {
          void animate(dragX, 0, FADE);
          settle(0);
        } else {
          settle(-vx / width());
        }
      },
    }
  );

  const withAction = (entry: StackEntry): StackEntry =>
    entry.action || !pageActions[entry.key] ? entry : { ...entry, action: pageActions[entry.key] };
  const barLayers = {
    top: withAction(layers.top),
    under: layers.under ? withAction(layers.under) : null,
  };
  const moving = layers.under !== null;
  const stack = entries.some((entry) => entry.key === layers.top.key)
    ? entries
    : [...entries, layers.top];
  const roleOf = (key: string): PageRole => {
    if (key === layers.top.key) return moving ? 'top' : 'alone';
    return key === layers.under?.key ? 'under' : 'hidden';
  };
  return (
    <div className="relative flex-1 min-h-0">
      {sheet && (
        <div
          aria-hidden="true"
          // Em px, como a altura da barra: com a letra a 200%, a alça não cobre o título.
          className="absolute left-1/2 top-[6px] z-20 h-[6px] w-[40px] -translate-x-1/2 rounded-full bg-line"
        />
      )}
      {/* A barra vem antes das telas no código: o leitor de tela e o Tab começam pelo `<`; fica por cima pelo z-index. */}
      <StackNavBar
        layers={barLayers}
        progress={progress}
        dragX={dragX}
        backLabel={backLabel}
        onBack={onBack}
      />
      {stack.map((entry) => {
        const role = roleOf(entry.key);
        return (
          <PageLayer
            key={entry.key}
            entry={entry}
            role={role}
            progress={progress}
            dragX={dragX}
            scrollerRef={role === 'top' || role === 'alone' ? scroller : undefined}
            onAction={setPageAction}
          />
        );
      })}
    </div>
  );
}

/** `max-w-lg` e `max-w-4xl` de conteúdo, somados ao recuo dos lados. */
const PAGE_WIDTH = {
  form: 'mx-auto w-full max-w-[576px]',
  content: 'mx-auto w-full max-w-[960px]',
} as const;

type PageRole = 'top' | 'under' | 'alone' | 'hidden';

/**
 * Conteúdo da tela, recalculado só quando quem monta a pilha o renova. As trocas de papel durante a
 * animação (de baixo, de cima, escondida) só mexem na posição: sem isto, cada troca redesenhava a tela
 * inteira duas vezes a mais, e o primeiro e o último quadro engasgavam no celular.
 */
const PageContent = memo(function PageContent({ render }: { render: () => ReactNode }) {
  return <>{render()}</>;
});

function PageLayer({
  entry,
  role,
  progress,
  dragX,
  scrollerRef,
  onAction,
}: {
  entry: StackEntry;
  role: PageRole;
  progress: MotionValue<number>;
  dragX: MotionValue<number>;
  scrollerRef?: RefObject<HTMLDivElement | null>;
  onAction: (key: string, action: StackAction | null) => void;
}) {
  const reduced = useReducedMotion();
  // Parada no lugar quando não é a de cima em movimento; avisa as páginas só na primeira vez.
  const [settled] = useState(() => createStackPageSettledStore(role !== 'top'));
  useEffect(() => settled.set(role !== 'top'), [settled, role]);
  const setAction = useMemo(
    () => (action: StackAction | null) => onAction(entry.key, action),
    [onAction, entry.key]
  );
  const slide = useTransform(progress, (q) => {
    if (role === 'top') return `${(1 - q) * 100}%`;
    if (role === 'under') return `${-RECEDE_SHIFT * 100 * q}%`;
    return '0%';
  });
  const fade = useTransform(progress, (q) => (role === 'top' ? q : 1));
  const veil = useTransform(progress, (q) => q);
  return (
    <motion.div
      ref={scrollerRef}
      inert={role === 'hidden'}
      aria-hidden={role === 'hidden' || undefined}
      style={{
        x: reduced ? (role === 'top' ? dragX : 0) : slide,
        opacity: reduced ? fade : 1,
      }}
      className={cn(
        // `isolate`: o `z-index` de dentro de uma tela não passa por cima da outra. Paradas, as telas não
        // têm `transform`, e o `z-10` da raiz do painel pintava a raiz sobre a página aberta.
        'absolute inset-0 isolate overflow-y-auto overscroll-contain no-scrollbar bg-app',
        // O campo que recebe o foco para acima da barra fixa, e não atrás dela.
        'has-[[data-sticky-bar]]:scroll-pb-44',
        // A tela de trás continua desenhada, coberta pela de cima (opaca) e fora do toque e do leitor de
        // tela (`inert`): voltar não precisa redesenhá-la, e o primeiro quadro da volta não engasga.
        role === 'top' && 'shadow-[-8px_0_24px_rgba(0,0,0,0.12)]',
        // Camada própria só enquanto se move: o deslize fica no compositor, sem redesenhar a tela.
        (role === 'top' || role === 'under') && 'will-change-transform'
      )}
    >
      <StackPageActionContext.Provider value={setAction}>
        <StackPageSettledContext.Provider value={settled}>
          {entry.bare ? (
            <PageContent render={entry.render} />
          ) : (
            <div
              style={{ paddingTop: entry.navBar ? NAV_BAR_HEIGHT + 8 : 28 }}
              className={cn(
                // As folgas da página viram variáveis: uma barra fixa vai de ponta a ponta (`StickyBar`).
                '[--page-gap-x:1.5rem] sm:[--page-gap-x:2rem] [--page-gap-b:calc(env(safe-area-inset-bottom,0px)+2rem)]',
                'min-h-full flex flex-col px-[var(--page-gap-x)] pb-[var(--page-gap-b)]',
                entry.width && PAGE_WIDTH[entry.width]
              )}
            >
              <PageContent render={entry.render} />
            </div>
          )}
        </StackPageSettledContext.Provider>
      </StackPageActionContext.Provider>
      {role === 'under' && (
        <motion.div
          aria-hidden="true"
          style={{ opacity: veil }}
          className="pointer-events-none absolute inset-0 bg-recede"
        />
      )}
    </motion.div>
  );
}
