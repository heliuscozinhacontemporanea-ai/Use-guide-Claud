import { useEffect, useSyncExternalStore } from 'react';
import { stableErrorCode } from '../utils/stableErrorCode';

interface Snapshot<T> {
  key: string | null;
  data: T | null;
  error: string | null;
  loadedAt: number;
}

/**
 * Dado lido uma vez e mostrado em várias telas ao mesmo tempo (Início, Equipe, selos). A chave separa
 * quem está vendo: outra conta que entre na mesma aba não vê o dado de quem saiu.
 */
export interface SharedResource<T> {
  /** Lê de novo (depois de uma escrita); as telas ficam com o dado anterior até a resposta chegar. */
  refresh(key: string): Promise<void>;
  /** @internal usado por `useSharedResource`. */
  subscribe(listener: () => void): () => void;
  /** @internal usado por `useSharedResource`. */
  snapshot(): Snapshot<T>;
  /** @internal abrir uma tela relê em silêncio o que for mais velho que isto. */
  readonly maxAgeMs: number;
}

export interface SharedResourceState<T> {
  data: T | null;
  /** Primeira leitura desta chave. */
  loading: boolean;
  /** Código estável (§10.2) da falha, só enquanto não há dado para mostrar. */
  error: string | null;
  retry: () => void;
}

const MAX_AGE_MS = 30_000;

export function createSharedResource<T>(
  load: () => Promise<T>,
  maxAgeMs = MAX_AGE_MS
): SharedResource<T> {
  let state: Snapshot<T> = { key: null, data: null, error: null, loadedAt: 0 };
  let pending: { key: string; promise: Promise<void> } | null = null;
  const listeners = new Set<() => void>();

  const publish = (next: Snapshot<T>) => {
    state = next;
    for (const listener of listeners) listener();
  };

  return {
    refresh(key) {
      if (state.key !== key) publish({ key, data: null, error: null, loadedAt: 0 });
      // Telas abertas juntas (e o StrictMode) dividem a mesma leitura.
      if (pending?.key === key) return pending.promise;
      const promise = load()
        .then(
          (data) => {
            if (state.key === key) publish({ key, data, error: null, loadedAt: Date.now() });
          },
          (failure: unknown) => {
            if (state.key === key) publish({ ...state, error: stableErrorCode(failure) });
          }
        )
        .finally(() => {
          if (pending?.promise === promise) pending = null;
        });
      pending = { key, promise };
      return promise;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    snapshot: () => state,
    maxAgeMs,
  };
}

/** Lê o recurso para `key` (`null` não lê: a pessoa não tem a permissão). */
export function useSharedResource<T>(
  resource: SharedResource<T>,
  key: string | null
): SharedResourceState<T> {
  const snapshot = useSyncExternalStore(resource.subscribe, resource.snapshot);
  useEffect(() => {
    if (key === null) return;
    const current = resource.snapshot();
    const fresh = current.key === key && Date.now() - current.loadedAt < resource.maxAgeMs;
    if (!fresh) void resource.refresh(key);
  }, [resource, key]);
  const mine = key !== null && snapshot.key === key ? snapshot : null;
  const data = mine?.data ?? null;
  const error = data === null ? (mine?.error ?? null) : null;
  return {
    data,
    loading: key !== null && data === null && error === null,
    error,
    retry: () => {
      if (key !== null) void resource.refresh(key);
    },
  };
}
