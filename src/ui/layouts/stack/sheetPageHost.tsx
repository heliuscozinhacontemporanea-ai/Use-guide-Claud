import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { StackEntry } from './stackTypes';

/** Página que um `Dialog` abre dentro da folha em que está (DESIGN.md §8, uma folha por vez, D38). */
export interface SheetPageRequest {
  id: string;
  title?: string;
  /** O `<`, o arraste para a direita e o Esc: quem abriu a página a fecha. */
  onBack: () => void;
}

export interface SheetPageHost {
  open: (page: SheetPageRequest) => void;
  /** A página sai deslizando; o lugar dela continua desenhado até a troca terminar. */
  close: (id: string) => void;
  /** Onde o conteúdo da página é desenhado (por portal); `null` até a página entrar na pilha. */
  slotOf: (id: string) => HTMLElement | null;
}

interface HostPage extends SheetPageRequest {
  slot: HTMLElement | null;
  leaving: boolean;
}

const SheetPageHostContext = createContext<SheetPageHost | null>(null);
export const SheetPageHostProvider = SheetPageHostContext.Provider;

/** A folha em pilha mais próxima, para o `Dialog` de dentro dela virar página. */
export function useSheetPageHost(): SheetPageHost | null {
  return useContext(SheetPageHostContext);
}

/**
 * Folhas em pilha abertas, da de baixo para a de cima. O login e a confirmação de e-mail são
 * montados fora das telas (na raiz do app) e entram como página na folha de cima, quando há uma.
 */
let openHosts: readonly SheetPageHost[] = [];
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => openHosts;

export function useTopSheetPageHost(): SheetPageHost | null {
  return useSyncExternalStore(subscribe, snapshot, snapshot).at(-1) ?? null;
}

function registerOpenHost(host: SheetPageHost) {
  openHosts = [...openHosts, host];
  for (const listener of listeners) listener();
  return () => {
    openHosts = openHosts.filter((item) => item !== host);
    for (const listener of listeners) listener();
  };
}

/**
 * Estado das páginas abertas por `Dialog` dentro de uma folha em pilha: as telas que entram depois
 * das da própria folha e o voltar da de cima.
 */
export function useSheetPages(open: boolean) {
  const [pages, setPages] = useState<HostPage[]>([]);
  const renders = useRef(new Map<string, () => ReactNode>());

  const setSlot = useCallback((id: string, slot: HTMLElement | null) => {
    setPages((current) => {
      const page = current.find((item) => item.id === id);
      if (!page || page.slot === slot) return current;
      // O lugar saiu da tela depois de a página sair deslizando: ela já pode ser esquecida.
      if (!slot && page.leaving) return current.filter((item) => item.id !== id);
      return current.map((item) => (item.id === id ? { ...item, slot } : item));
    });
  }, []);

  const openPage = useCallback((request: SheetPageRequest) => {
    setPages((current) => {
      const page = current.find((item) => item.id === request.id);
      if (!page) return [...current, { ...request, slot: null, leaving: false }];
      if (!page.leaving && page.title === request.title && page.onBack === request.onBack) {
        return current;
      }
      return current.map((item) =>
        item === page
          ? { ...page, title: request.title, onBack: request.onBack, leaving: false }
          : item
      );
    });
  }, []);

  const closePage = useCallback((id: string) => {
    setPages((current) =>
      current.some((item) => item.id === id && !item.leaving)
        ? current.map((item) => (item.id === id ? { ...item, leaving: true } : item))
        : current
    );
  }, []);

  /** Chamado quando a tela de cima termina de sair: solta as páginas que já saíram. */
  const prune = useCallback(() => {
    setPages((current) =>
      current.some((item) => item.leaving) ? current.filter((item) => !item.leaving) : current
    );
  }, []);

  const host = useMemo<SheetPageHost>(
    () => ({
      open: openPage,
      close: closePage,
      slotOf: (id) => pages.find((item) => item.id === id)?.slot ?? null,
    }),
    [openPage, closePage, pages]
  );

  // Folha fechada: as páginas somem com ela.
  useLayoutEffect(() => {
    if (open) return;
    renders.current.clear();
    setPages((current) => (current.length ? [] : current));
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    return registerOpenHost(host);
  }, [open, host]);

  const renderFor = (id: string) => {
    let render = renders.current.get(id);
    if (!render) {
      render = () => <div ref={(node) => setSlot(id, node)} className="flex-1 flex flex-col" />;
      renders.current.set(id, render);
    }
    return render;
  };

  const shown = pages.filter((page) => !page.leaving);
  const entries: StackEntry[] = shown.map((page) => ({
    key: `sheet-page:${page.id}`,
    title: page.title,
    navBar: true,
    render: renderFor(page.id),
  }));
  return { host, entries, back: shown.at(-1)?.onBack ?? null, prune };
}
