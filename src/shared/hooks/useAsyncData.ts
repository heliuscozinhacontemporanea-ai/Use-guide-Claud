import { useCallback, useEffect, useRef, useState } from 'react';
import { stableErrorCode } from '../utils/stableErrorCode';

export interface AsyncData<T> {
  data: T | null;
  /** Primeira leitura desta chave; reler (`reload`) não volta a carregar a tela. */
  loading: boolean;
  /** Código estável (§10.2) da última falha. */
  error: string | null;
  reload: () => void;
  /** Troca o dado depois de uma escrita, sem ler de novo. */
  setData: (data: T) => void;
}

interface State<T> {
  key: string | null;
  data: T | null;
  error: string | null;
}

/**
 * Lê `load` quando `key` muda (`null` não lê). Trocar a chave limpa o dado anterior, para a tela nunca
 * mostrar a lista de outro filtro; a resposta de uma chave antiga é descartada.
 */
export function useAsyncData<T>(key: string | null, load: () => Promise<T>): AsyncData<T> {
  const loadRef = useRef(load);
  loadRef.current = load;
  const [state, setState] = useState<State<T>>({ key, data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` existe só para ler de novo.
  useEffect(() => {
    if (key === null) return;
    let active = true;
    setState((prev) => ({ key, data: prev.key === key ? prev.data : null, error: null }));
    loadRef.current().then(
      (data) => {
        if (active) setState({ key, data, error: null });
      },
      (failure: unknown) => {
        if (active) setState((prev) => ({ ...prev, key, error: stableErrorCode(failure) }));
      }
    );
    return () => {
      active = false;
    };
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const setData = useCallback((data: T) => setState((prev) => ({ ...prev, data })), []);
  const current = state.key === key;
  const data = current ? state.data : null;
  const error = current ? state.error : null;
  return { data, loading: key !== null && data === null && error === null, error, reload, setData };
}
