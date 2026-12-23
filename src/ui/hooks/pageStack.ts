import { useSyncExternalStore } from 'react';

const KEY = 'ugPages';

function markers(): string[] {
  const state = window.history.state as Record<string, unknown> | null;
  const value = state?.[KEY];
  return Array.isArray(value) ? (value as string[]) : [];
}

/** Quantas páginas ou passos estão abertos por cima da tela atual, em qualquer pilha. */
export function openPageCount(): number {
  return markers().length;
}

/** Páginas abertas por cima de uma tela, guardadas fora do React (`usePageStack` lê). */
export interface PageStack<T> {
  push: (page: T) => void;
  /** Fecha a página de cima (ou as `count` de cima): pelo histórico, se a entrada dela for a atual. */
  back: (count?: number) => void;
  /**
   * Troca a página de cima por outra, sem mexer no histórico: voltar dela leva à de baixo (ex.: a oferta
   * recém-criada sai do editor direto para os horários).
   */
  replace: (page: T) => void;
  /** Fecha todas as páginas desta pilha (ex.: ir para outra aba a partir de uma página). */
  clear: () => void;
  /**
   * Como `clear`, mas resolve só quando as entradas já saíram do histórico: quem navega em seguida
   * (ex.: o trilho do console) não corre com o `history.go`, que é assíncrono.
   */
  closeAll: () => Promise<void>;
  getPages: () => readonly T[];
  subscribe: (listener: () => void) => () => void;
}

/**
 * Pilha de páginas com entrada no histórico (DESIGN.md P19): o voltar do Android, o gesto do iPhone e
 * o voltar do navegador fecham a de cima. A entrada repete a URL e o estado do React Router e só
 * acrescenta a marca da página.
 *
 * Fica fora do componente da tela de base de propósito: abrir ou fechar uma página só redesenha quem
 * monta a pilha, não a tela inteira (no painel do parceiro, isso tirava um quadro longo de cada troca).
 */
export function createPageStack<T>(scope: string): PageStack<T> {
  let pages: readonly T[] = [];
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };
  const depth = () => markers().filter((marker) => marker.startsWith(`${scope}#`)).length;
  const onPop = () => {
    const open = depth();
    if (pages.length > open) {
      pages = pages.slice(0, open);
      emit();
    }
  };

  const closeAll = () =>
    new Promise<void>((resolve) => {
      const open = depth();
      if (pages.length > 0) {
        pages = [];
        emit();
      }
      // As entradas saem do histórico depois; quando o `popstate` chegar, não há mais o que fechar.
      if (open > 0 && markers().at(-1)?.startsWith(`${scope}#`)) {
        window.addEventListener('popstate', () => resolve(), { once: true });
        window.history.go(-open);
      } else {
        resolve();
      }
    });

  return {
    push(page) {
      const state = (window.history.state as Record<string, unknown> | null) ?? {};
      window.history.pushState(
        { ...state, [KEY]: [...markers(), `${scope}#${pages.length + 1}`] },
        ''
      );
      pages = [...pages, page];
      emit();
    },
    replace(page) {
      if (pages.length === 0) return;
      pages = [...pages.slice(0, -1), page];
      emit();
    },
    back(count = 1) {
      // Chamado direto de um `onClick`, `count` chega como o evento do clique.
      const asked = typeof count === 'number' ? count : 1;
      const steps = Math.max(1, Math.min(asked, pages.length));
      if (markers().at(-1)?.startsWith(`${scope}#`)) {
        window.history.go(-Math.min(steps, depth()));
        return;
      }
      pages = pages.slice(0, -steps);
      emit();
    },
    clear() {
      void closeAll();
    },
    closeAll,
    getPages: () => pages,
    subscribe(listener) {
      if (listeners.size === 0) window.addEventListener('popstate', onPop);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('popstate', onPop);
      };
    },
  };
}

/** Páginas abertas agora; redesenha só o componente que chama. */
export function usePageStack<T>(stack: PageStack<T>): readonly T[] {
  return useSyncExternalStore(stack.subscribe, stack.getPages, stack.getPages);
}
