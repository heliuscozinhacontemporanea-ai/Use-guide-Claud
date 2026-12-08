import { useCallback, useEffect, useRef, useState } from 'react';
import { stableErrorCode } from '../utils/stableErrorCode';

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface PagedData<T> {
  items: T[] | null;
  loading: boolean;
  loadingMore: boolean;
  /** Falha da primeira página; numa releitura, a lista anterior continua em `items`. */
  error: string | null;
  /** Falha de "Ver mais" (a lista continua na tela). */
  moreError: string | null;
  hasMore: boolean;
  loadMore: () => void;
  reload: () => void;
}

interface State<T> {
  key: string;
  items: T[] | null;
  cursor: string | null;
  error: string | null;
  moreError: string | null;
  loadingMore: boolean;
}

const initial = <T>(key: string): State<T> => ({
  key,
  items: null,
  cursor: null,
  error: null,
  moreError: null,
  loadingMore: false,
});

/**
 * Lista paginada por cursor (AGENTS.md §6.4): a primeira página quando `key` muda e as seguintes com
 * `loadMore`. Respostas de uma chave antiga são descartadas.
 */
export function usePagedData<T>(
  key: string,
  loadPage: (cursor?: string) => Promise<Page<T>>
): PagedData<T> {
  const loadRef = useRef(loadPage);
  loadRef.current = loadPage;
  // Cada leitura da primeira página abre uma geração; "Ver mais" de uma geração antiga é descartado.
  const generation = useRef(0);
  const [state, setState] = useState<State<T>>(() => initial(key));
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` existe só para ler de novo.
  useEffect(() => {
    const mine = ++generation.current;
    // Reler a mesma chave deixa a lista na tela até a resposta chegar.
    setState((prev) => (prev.key === key ? { ...prev, loadingMore: false } : initial(key)));
    loadRef.current().then(
      (page) => {
        if (generation.current !== mine) return;
        setState({ ...initial(key), items: page.items, cursor: page.nextCursor });
      },
      (failure: unknown) => {
        if (generation.current !== mine) return;
        setState((prev) => ({
          ...initial(key),
          items: prev.items,
          error: stableErrorCode(failure),
        }));
      }
    );
  }, [key, attempt]);

  const loadMore = useCallback(() => {
    const { cursor, loadingMore } = state;
    if (!cursor || loadingMore) return;
    const mine = generation.current;
    setState((prev) => ({ ...prev, loadingMore: true, moreError: null }));
    loadRef.current(cursor).then(
      (page) => {
        if (generation.current !== mine) return;
        setState((prev) => ({
          ...prev,
          items: [...(prev.items ?? []), ...page.items],
          cursor: page.nextCursor,
          loadingMore: false,
        }));
      },
      (failure: unknown) => {
        if (generation.current !== mine) return;
        setState((prev) => ({ ...prev, loadingMore: false, moreError: stableErrorCode(failure) }));
      }
    );
  }, [state]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const current = state.key === key ? state : initial<T>(key);
  return {
    items: current.items,
    loading: current.items === null && current.error === null,
    loadingMore: current.loadingMore,
    error: current.error,
    moreError: current.moreError,
    hasMore: current.cursor !== null,
    loadMore,
    reload,
  };
}
