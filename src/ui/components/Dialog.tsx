import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { type ReactNode, useCallback, useId, useLayoutEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '../../shared/utils/cn';
import {
  type SheetPageHost,
  useSheetPageHost,
  useTopSheetPageHost,
} from '../layouts/stack/sheetPageHost';
import { StackSheet } from '../layouts/stack/StackSheet';
import { useSheetLayer } from '../motion/sheetLayers';
import { DialogPanel, type SheetSize } from './sheet/DialogPanel';
import { useSheetHistory } from './sheet/useSheetHistory';

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Altura no celular (DESIGN.md §8, D38): `half` (metade da tela) só para conteúdo curto que não
   * muda e cabe sem rolar em francês numa tela de 320 × 568; `full` (até a área segura) para
   * formulário, lista, dado do servidor e folha com páginas. Fixa do começo ao fim.
   */
  size: 'half' | 'full';
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  /**
   * Folha que abre páginas: usa a barra da D33 (`<` e título no centro) e os `Dialog` de dentro dela
   * entram como páginas, da direita, em vez de outra folha por cima. Sempre cheia.
   */
  pages?: boolean;
  /**
   * Montado fora das telas (login, confirmação de e-mail): com uma folha em pilha aberta, entra
   * como página nela.
   */
  joinOpenSheet?: boolean;
  /** Por cima de uma tela cheia (modo portaria): é sempre folha, nunca página. */
  nested?: boolean;
  /** false: passo obrigatório, sem botão fechar, Esc, toque fora, arraste nem voltar. */
  dismissible?: boolean;
}

/**
 * Toda folha ou diálogo do app (DESIGN.md §7, §8, §9, D33, D38). No celular é uma folha que sobe
 * com a mola padrão até o tamanho dela, fecha arrastando para baixo e entra no histórico; a primeira
 * folha aberta faz o app virar cartão. Do `sm:` em diante é um cartão central. Aberto de dentro de
 * outra folha, vira página dela: uma folha por vez.
 */
export function Dialog(props: DialogProps) {
  const contextHost = useSheetPageHost();
  const topHost = useTopSheetPageHost();
  const host = props.nested ? null : (contextHost ?? (props.joinOpenSheet ? topHost : null));
  if (host) return <DialogPage host={host} {...props} />;
  if (props.pages) return <DialogStack {...props} />;
  return <DialogSheet {...props} />;
}

function DialogSheet({
  open,
  onOpenChange,
  size,
  title,
  description,
  children,
  className,
  nested = false,
  dismissible = true,
}: DialogProps) {
  const { t } = useTranslation();
  const id = useId();
  const layer = useSheetLayer(id, open);
  // A folha de baixo continua puxando o fundo enquanto sai, já fora da lista de abertas.
  const drivesBackdrop = useRef(false);
  if (open) drivesBackdrop.current = layer.isBottom;
  const releaseVelocity = useRef<number | undefined>(undefined);

  useSheetHistory(id, open && dismissible, () => onOpenChange(false));

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RadixDialog.Portal forceMount key="dialog">
            <DialogPanel
              nested={nested}
              size={size satisfies SheetSize}
              dismissible={dismissible}
              drivesBackdrop={drivesBackdrop.current}
              receded={layer.hasAbove}
              className={className}
              releaseVelocity={releaseVelocity}
              onDragClose={(velocity) => {
                releaseVelocity.current = velocity;
                onOpenChange(false);
              }}
            >
              <div
                aria-hidden="true"
                className="mx-auto -mt-2 mb-4 h-1.5 w-10 rounded-full bg-line sm:hidden"
              />
              {title && (
                <RadixDialog.Title className="text-title font-semibold text-ink mb-1 pr-10">
                  {title}
                </RadixDialog.Title>
              )}
              {description && (
                <RadixDialog.Description className="text-meta text-ink-muted mb-4">
                  {description}
                </RadixDialog.Description>
              )}

              {children}

              {dismissible && (
                <RadixDialog.Close
                  aria-label={t('common.close')}
                  className={cn(
                    'press absolute top-4 right-4 w-11 h-11 flex items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/[0.06]',
                    'focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none'
                  )}
                >
                  <X size={20} aria-hidden="true" />
                </RadixDialog.Close>
              )}
            </DialogPanel>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
}

/** Descrição no topo da página ou da folha com páginas, no lugar do subtítulo da folha. */
function PageDescription({ text }: { text?: string }) {
  return text ? <p className="text-meta text-ink-muted mb-4">{text}</p> : null;
}

/** Folha com páginas (D38): a mesma folha em pilha do Perfil, com a barra da D33. */
function DialogStack({
  open,
  onOpenChange,
  title,
  description,
  children,
  dismissible = true,
}: DialogProps) {
  const { t } = useTranslation();
  const id = useId();
  useSheetHistory(id, open && dismissible, () => onOpenChange(false));
  const close = () => onOpenChange(false);
  return (
    <StackSheet
      isOpen={open}
      onClose={close}
      onBack={close}
      entries={[
        {
          key: 'root',
          title,
          navBar: true,
          render: () => (
            <>
              <PageDescription text={description} />
              {children}
            </>
          ),
        },
      ]}
      labels={{ back: t('settings.back'), close: t('common.close'), dialog: title ?? '' }}
    />
  );
}

let pageSeq = 0;

/**
 * Página aberta dentro da folha em que o `Dialog` está (D38). O conteúdo é desenhado por portal no
 * lugar da página; ao fechar, continua desenhado enquanto ela sai deslizando.
 */
function DialogPage({
  host,
  open,
  onOpenChange,
  title,
  description,
  children,
  dismissible = true,
}: DialogProps & { host: SheetPageHost }) {
  const baseId = useId();
  // Cada abertura é uma página nova: a anterior pode ainda estar saindo.
  const openKey = useMemo(() => (open ? ++pageSeq : 0), [open]);
  const lastKey = useRef(openKey);
  if (openKey) lastKey.current = openKey;
  const pageId = `${baseId}-${lastKey.current}`;
  const latest = useRef(onOpenChange);
  latest.current = onOpenChange;
  const back = useCallback(() => latest.current(false), []);
  const { open: openPage, close: closePage, slotOf } = host;

  useSheetHistory(baseId, open && dismissible, back);

  useLayoutEffect(() => {
    if (open) openPage({ id: pageId, title, onBack: back });
  }, [openPage, open, pageId, title, back]);

  useLayoutEffect(() => {
    if (!open) return;
    return () => closePage(pageId);
  }, [closePage, open, pageId]);

  const content = useRef<ReactNode>(null);
  if (open) {
    content.current = (
      <>
        <PageDescription text={description} />
        {children}
      </>
    );
  }
  const slot = slotOf(pageId);
  useGhostOnUnmount(slot);
  return slot ? createPortal(content.current, slot) : null;
}

/**
 * Quem abriu a página pode tirá-la da tela de uma vez (ex.: `{editing && <Dialog …/>}`). Uma cópia do
 * conteúdo fica no lugar dela enquanto ela sai deslizando, para não sair em branco.
 */
function useGhostOnUnmount(slot: HTMLElement | null) {
  const ghosts = useRef<Node[]>([]);
  useLayoutEffect(() => {
    // StrictMode desmonta e monta de novo na hora: as cópias desse ensaio saem.
    for (const node of ghosts.current) node.parentNode?.removeChild(node);
    ghosts.current = [];
    if (!slot) return;
    return () => {
      ghosts.current = [...slot.childNodes].map((node) => slot.appendChild(node.cloneNode(true)));
    };
  }, [slot]);
}
