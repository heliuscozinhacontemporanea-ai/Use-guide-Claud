import * as RadixDialog from '@radix-ui/react-dialog';
import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  usePresence,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Z_INDEX } from '../../../shared/constants/zIndex';
import { cn } from '../../../shared/utils/cn';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useStackGestures } from '../../layouts/stack/useStackGestures';
import { readSafeAreaTop } from '../../motion/safeAreaTop';
import { stackSheetProgress } from '../../motion/stackSheetProgress';
import {
  CARD_PEEK_PX,
  DIALOG_IN,
  DIALOG_OUT,
  FADE,
  OVERDRAG_RESISTANCE,
  SHEET_CLOSE_FRACTION,
  SHEET_CLOSE_VELOCITY,
  SPRING,
} from '../../motion/tokens';

/** Os dois tamanhos da folha (DESIGN.md §8, D38). */
export type SheetSize = 'half' | 'full';

interface DialogPanelProps {
  nested: boolean;
  size: SheetSize;
  dismissible: boolean;
  /** É a primeira folha aberta: o app atrás vira cartão junto com ela. */
  drivesBackdrop: boolean;
  /** Outra folha abriu por cima: esta recua. */
  receded: boolean;
  className?: string;
  /** Velocidade do dedo ao soltar fechando (px/s), para a saída continuar o movimento. */
  releaseVelocity: RefObject<number | undefined>;
  onDragClose: (velocity: number) => void;
  children: ReactNode;
}

/** Fundo e folha com a entrada, a saída e o arraste (dentro do `Portal` do Radix, montado à força). */
export function DialogPanel(props: DialogPanelProps) {
  const isPhone = !useMediaQuery('(min-width: 640px)');
  return isPhone ? <PhoneSheet {...props} /> : <CenteredCard {...props} />;
}

function Overlay({
  nested,
  opacity,
  tinted = true,
}: {
  nested: boolean;
  opacity: MotionValue<number>;
  /** Sem cor quando o app atrás já virou cartão: o véu dele é o `recede` (DESIGN.md §9.1). */
  tinted?: boolean;
}) {
  return (
    <RadixDialog.Overlay forceMount asChild>
      <motion.div
        // Sem desfoque atrás das folhas (D33): o véu basta e pesa menos no celular.
        className={cn('fixed inset-0', tinted && 'bg-scrim')}
        style={{ opacity, zIndex: nested ? Z_INDEX.modalNested : Z_INDEX.modal }}
      />
    </RadixDialog.Overlay>
  );
}

function Content({
  nested,
  dismissible,
  className,
  style,
  sheetRef,
  children,
}: {
  nested: boolean;
  dismissible: boolean;
  className: string;
  style: Record<string, unknown>;
  sheetRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  return (
    <RadixDialog.Content
      forceMount
      asChild
      onEscapeKeyDown={(event) => !dismissible && event.preventDefault()}
      onPointerDownOutside={(event) => !dismissible && event.preventDefault()}
      // O Radix foca o primeiro controle (o botão fechar) e o anel aparece sem a pessoa usar o teclado.
      // Focar a própria folha mantém o Tab e o leitor de tela começando dentro do diálogo.
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        (event.currentTarget as HTMLElement).focus();
      }}
    >
      <motion.div
        ref={sheetRef}
        className={className}
        style={{ ...style, zIndex: nested ? Z_INDEX.modalNested : Z_INDEX.modal }}
      >
        {children}
      </motion.div>
    </RadixDialog.Content>
  );
}

// Altura fixa: os filhos não encolhem (o puxador sumia) e o que passa da altura rola dentro.
const SHEET_BASE =
  'fixed inset-x-0 bottom-0 mx-auto w-full max-w-md flex flex-col [&>*]:shrink-0 overflow-y-auto overscroll-contain p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] rounded-t-sheet bg-sheet border border-line shadow-2xl text-ink outline-none origin-top';

function PhoneSheet({
  nested,
  size,
  dismissible,
  drivesBackdrop,
  receded,
  className,
  releaseVelocity,
  onDragClose,
  children,
}: DialogPanelProps) {
  const reduced = useReducedMotion();
  const [isPresent, safeToRemove] = usePresence();
  const sheetRef = useRef<HTMLDivElement>(null);
  const height = useRef(window.innerHeight);
  // Cheia: para logo abaixo da área segura, na mesma altura da folha do Perfil (`StackSheet`).
  const [fullTop] = useState(() => Math.max(readSafeAreaTop(), 16) + CARD_PEEK_PX);
  // Deslocamento para baixo (px); `fade` só é usado com "reduzir movimento".
  const y = useMotionValue(window.innerHeight);
  const fade = useMotionValue(reduced ? 0 : 1);
  const shown = useTransform(
    [y, fade],
    ([offset = 0, f = 1]: number[]) => Math.max(0, Math.min(1, 1 - offset / height.current)) * f
  );
  const scale = useMotionValue(1);

  useLayoutEffect(() => {
    height.current = sheetRef.current?.offsetHeight || window.innerHeight;
    if (reduced) {
      y.set(0);
      void animate(fade, 1, FADE);
    } else {
      y.set(height.current);
      void animate(y, 0, SPRING);
    }
  }, [reduced, y, fade]);

  // A primeira folha leva o app atrás junto (vira cartão), na mesma posição do dedo ou da mola.
  useEffect(() => {
    if (!drivesBackdrop) return;
    stackSheetProgress.set(shown.get());
    const stop = shown.on('change', (value) => stackSheetProgress.set(value));
    return () => {
      stop();
      // Folha tirada da tela sem a animação de saída (o componente que a mostrava sumiu de uma vez):
      // sem isto, o app ficava preso como cartão, com o véu `recede` (o "fundo cinza").
      if (stackSheetProgress.get() > 0)
        void animate(stackSheetProgress, 0, reduced ? FADE : SPRING);
    };
  }, [drivesBackdrop, shown, reduced]);

  useEffect(() => {
    void animate(scale, receded ? 0.92 : 1, reduced ? FADE : SPRING);
  }, [receded, reduced, scale]);

  useEffect(() => {
    if (isPresent) return;
    const velocity = releaseVelocity.current;
    releaseVelocity.current = undefined;
    const run = reduced
      ? animate(fade, 0, FADE)
      : animate(y, height.current, { ...SPRING, velocity });
    void run.then(() => safeToRemove?.());
    return () => run.stop();
  }, [isPresent, reduced, y, fade, releaseVelocity, safeToRemove]);

  useStackGestures(
    sheetRef,
    { enabled: dismissible && isPresent, canGoBack: false, getScroller: () => sheetRef.current },
    {
      onSheetDrag: (dy) => y.set(dy > 0 ? dy : dy * OVERDRAG_RESISTANCE),
      onSheetRelease: (dy, vy) => {
        if (dy > height.current * SHEET_CLOSE_FRACTION || vy > SHEET_CLOSE_VELOCITY) {
          onDragClose(vy);
        } else {
          void animate(y, 0, reduced ? FADE : { ...SPRING, velocity: vy });
        }
      },
      onPageDragStart: () => undefined,
      onPageDrag: () => undefined,
      onPageRelease: () => undefined,
    }
  );

  return (
    <>
      {/* O app atrás vira cartão com o véu `recede`, que no tema escuro clareia; o `scrim` por cima o
          escurecia de novo. Por cima do modo portaria (`nested`) o que fica atrás é a portaria, e ela
          continua com o `scrim`. */}
      <Overlay nested={nested} opacity={shown} tinted={nested || !drivesBackdrop} />
      <Content
        nested={nested}
        dismissible={dismissible}
        sheetRef={sheetRef}
        className={cn(SHEET_BASE, className)}
        style={{
          y,
          scale,
          opacity: reduced ? fade : 1,
          ...(size === 'full' ? { top: fullTop } : { height: '50dvh' }),
        }}
      >
        {children}
        <RecedeVeil receded={receded} />
      </Content>
    </>
  );
}

function CenteredCard({
  nested,
  size,
  dismissible,
  receded,
  className,
  children,
}: DialogPanelProps) {
  const [isPresent, safeToRemove] = usePresence();
  const opacity = useMotionValue(0);
  const scale = useMotionValue(0.96);

  useEffect(() => {
    if (isPresent) {
      void animate(opacity, 1, DIALOG_IN);
      void animate(scale, receded ? 0.96 : 1, DIALOG_IN);
      return;
    }
    void animate(scale, 0.96, DIALOG_OUT);
    void animate(opacity, 0, DIALOG_OUT).then(() => safeToRemove?.());
  }, [isPresent, receded, opacity, scale, safeToRemove]);

  return (
    <>
      <Overlay nested={nested} opacity={opacity} />
      <Content
        nested={nested}
        dismissible={dismissible}
        className={cn(
          'fixed top-1/2 left-1/2 w-[calc(100%-2rem)] max-w-md max-h-[92dvh] flex flex-col [&>*]:shrink-0 overflow-y-auto overscroll-contain p-6 rounded-sheet bg-sheet border border-line shadow-2xl text-ink outline-none',
          // Cheia com altura fixa também no cartão: o conteúdo que carrega não faz o cartão crescer.
          size === 'full' && 'h-[min(92dvh,44rem)]',
          className
        )}
        style={{ x: '-50%', y: '-50%', opacity, scale }}
      >
        {children}
        <RecedeVeil receded={receded} />
      </Content>
    </>
  );
}

function RecedeVeil({ receded }: { receded: boolean }) {
  return (
    <motion.div
      aria-hidden="true"
      initial={false}
      animate={{ opacity: receded ? 1 : 0 }}
      transition={FADE}
      className="pointer-events-none absolute inset-0 rounded-[inherit] bg-recede"
    />
  );
}
