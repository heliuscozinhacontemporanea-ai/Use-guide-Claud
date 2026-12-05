import { animate, motion, useReducedMotion } from 'motion/react';
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Z_INDEX } from '../../../shared/constants/zIndex';
import { cn } from '../../../shared/utils/cn';
import { readSafeAreaTop } from '../../motion/safeAreaTop';
import { openSheetCount, useSheetLayer } from '../../motion/sheetLayers';
import { stackSheetProgress } from '../../motion/stackSheetProgress';
import { CARD_PEEK_PX, FADE, SPRING } from '../../motion/tokens';
import { SheetPageHostProvider, useSheetPages } from './sheetPageHost';
import { StackPages } from './StackPages';
import type { StackEntry } from './stackTypes';
import { useStackSheetMotion } from './useStackSheetMotion';

export interface StackSheetProps {
  isOpen: boolean;
  onClose: () => void;
  /** Volta uma tela (o `<` e o arrasto para a direita). Na primeira tela, o `<` fecha a folha. */
  onBack: () => void;
  /** Da primeira tela à de cima. */
  entries: StackEntry[];
  labels: { back: string; close: string; dialog: string };
  /** Algo que não é folha abriu por cima (ex.: login): ela recua como o fundo. */
  receded?: boolean;
  /** Ocupa a folha inteira no lugar da pilha, sem gestos (ex.: recorte da foto). */
  takeover?: ReactNode;
  /** Por cima de tudo na folha (ex.: aviso curto). */
  overlay?: ReactNode;
  /** A tela de cima terminou de sair ao voltar. */
  onPopped?: () => void;
}

/**
 * Folha em pilha (DESIGN.md §9.1, D33): sobe da base com a mola padrão e o fundo do app vira cartão
 * (`stackSheetProgress`). Dentro, as telas se empilham com a barra do topo fixa e os gestos da P18. O
 * fundo é o das telas (`bg-app`), para os cartões terem o mesmo contraste do resto do app (§5.1).
 */
export function StackSheet(props: StackSheetProps) {
  const { isOpen } = props;
  const reduced = useReducedMotion();
  // Folha aberta por cima desta (ex.: detalhe de uma compra): esta recua, como o fundo.
  const layer = useSheetLayer(useId(), isOpen);
  const [mounted, setMounted] = useState(isOpen);
  const releaseVelocity = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    if (isOpen) setMounted(true);
  }, [isOpen]);

  // Folha tirada da tela de uma vez (o pai deixou de mostrá-la, como o horário do painel ao fechar
  // arrastando): sem isto, o app atrás ficava preso como cartão, encolhido e com o véu.
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  useEffect(
    () => () => {
      // Outra folha abriu no lugar desta (ex.: o ingresso recebido leva a Ingressos): o fundo fica cartão.
      if (stackSheetProgress.get() <= 0 || openSheetCount() > 0) return;
      // O motion para a animação de um valor sem ninguém ouvindo; a folha que saiu deixou de ouvir.
      const keep = stackSheetProgress.on('change', () => undefined);
      void animate(stackSheetProgress, 0, reducedRef.current ? FADE : SPRING).then(keep, keep);
    },
    []
  );

  // Um `Dialog` aberto de dentro da folha entra como página dela (DESIGN.md §8, uma folha por vez).
  const pages = useSheetPages(isOpen);

  if (!mounted) return null;
  return createPortal(
    <SheetPageHostProvider value={pages.host}>
      <SheetBody
        {...props}
        entries={pages.entries.length ? [...props.entries, ...pages.entries] : props.entries}
        onBack={pages.back ?? props.onBack}
        onPopped={() => {
          pages.prune();
          props.onPopped?.();
        }}
        receded={Boolean(props.receded) || layer.hasAbove}
        othersOpen={layer.othersOpen}
        releaseVelocity={releaseVelocity}
        onExited={() => setMounted(false)}
        onDismissDrag={(velocity) => {
          releaseVelocity.current = velocity;
          props.onClose();
        }}
      />
    </SheetPageHostProvider>,
    document.body
  );
}

function SheetBody({
  isOpen,
  onClose,
  onBack,
  entries,
  labels,
  receded = false,
  takeover,
  overlay,
  onPopped,
  onDismissDrag,
  othersOpen,
  releaseVelocity,
  onExited,
}: StackSheetProps & {
  onDismissDrag: (velocity: number) => void;
  othersOpen: boolean;
  releaseVelocity: RefObject<number | undefined>;
  onExited: () => void;
}) {
  const reduced = useReducedMotion();
  const [safeTop] = useState(() => readSafeAreaTop());
  const top = Math.max(safeTop, 16) + CARD_PEEK_PX;
  const sheetRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(() => window.innerHeight - top);
  useLayoutEffect(() => {
    const update = () => setHeight(sheetRef.current?.offsetHeight ?? window.innerHeight - top);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [top]);

  // "Reduzir movimento": o automático esmaece; o arraste do dedo continua movendo a folha (dragY).
  const { y, opacity, dragY } = useStackSheetMotion({
    isOpen,
    height,
    reduced: Boolean(reduced),
    othersOpen,
    releaseVelocity,
    onExited,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Tecla numa tela cheia aberta por cima (modo portaria): é dela, não da folha.
      const target = e.target instanceof Element ? e.target.closest('[aria-modal="true"]') : null;
      if (target && target !== sheetRef.current) return;
      if (e.key === 'Tab') {
        keepFocusInside(sheetRef.current, e);
        return;
      }
      if (e.key !== 'Escape') return;
      if (entries.length > 1) onBack();
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entries.length, onBack, onClose]);

  // Foco vai para a folha ao abrir e volta para quem a abriu ao fechar (DESIGN.md §11). Uma tela feita
  // para digitar (a busca) marca o campo com `data-autofocus`, e o foco vai direto para ele.
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const target =
      sheetRef.current?.querySelector<HTMLElement>('[data-autofocus]') ?? sheetRef.current;
    target?.focus({ preventScroll: true });
    return () => opener?.focus({ preventScroll: true });
  }, [isOpen]);

  return (
    <motion.div
      ref={sheetRef}
      role="dialog"
      aria-modal="true"
      aria-label={labels.dialog}
      tabIndex={-1}
      style={{ y, opacity, top, zIndex: Z_INDEX.modal }}
      animate={{ scale: receded ? 0.92 : 1 }}
      transition={reduced ? FADE : SPRING}
      className={cn(
        // `clip-path` além do `overflow-hidden`: no Safari, o canto arredondado não corta as páginas que
        // deslizam (camadas próprias, `will-change`), e a folha ficava com os cantos retos na troca.
        'fixed inset-x-0 bottom-0 mx-auto w-full max-w-[480px] flex flex-col overflow-hidden rounded-t-sheet [clip-path:inset(0_round_var(--radius-sheet)_var(--radius-sheet)_0_0)] outline-none origin-top',
        takeover ? 'bg-black' : 'bg-app text-ink'
      )}
    >
      {takeover ?? (
        <StackPages
          containerRef={sheetRef}
          entries={entries}
          backLabel={entries.length > 1 ? labels.back : labels.close}
          onBack={entries.length > 1 ? onBack : onClose}
          sheet={{ height, dragY, onDismissDrag }}
          onPopped={onPopped}
        />
      )}
      {overlay}
      <RecedeVeil receded={receded} />
    </motion.div>
  );
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Tab e Shift+Tab circulam dentro da folha, só entre o que está visível (as telas de trás são `inert`). */
function keepFocusInside(sheet: HTMLElement | null, event: KeyboardEvent) {
  if (!sheet) return;
  const items = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.closest('[inert]')
  );
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return;
  const active = document.activeElement;
  const outside = !(active instanceof Node) || !sheet.contains(active) || active === sheet;
  if (event.shiftKey && (outside || active === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (outside || active === last)) {
    event.preventDefault();
    first.focus();
  }
}

function RecedeVeil({ receded }: { receded: boolean }) {
  return (
    <motion.div
      aria-hidden="true"
      initial={false}
      animate={{ opacity: receded ? 1 : 0 }}
      transition={FADE}
      className="pointer-events-none absolute inset-0 z-20 bg-recede"
    />
  );
}
