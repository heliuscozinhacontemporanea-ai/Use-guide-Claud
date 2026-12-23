import { useRef, useState } from 'react';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { searchConsoleUseCase } from '../application/usecases/searchConsoleUseCase';
import type { ConsoleSearchResult } from '../types/casework';
import { useReloadOnChange } from './useReloadOnChange';

interface SearchState {
  /** O que foi buscado, para saber se o "não encontrado" fala de número ou de pessoa. */
  text: string;
  result: ConsoleSearchResult | null;
  error: string | null;
  loading: boolean;
}

const NOTHING: SearchState = { text: '', result: null, error: null, loading: false };

/** Busca só ao enviar: buscar por dado de pessoa fica na Auditoria, e cada letra viraria uma entrada. */
export function useConsoleSearch() {
  const [state, setState] = useState(NOTHING);
  const round = useRef(0);

  const run = async (text: string, keep: boolean) => {
    const mine = ++round.current;
    setState((prev) => ({ text, result: keep ? prev.result : null, error: null, loading: true }));
    const done = await searchConsoleUseCase(text).then(
      (result) => ({ result, error: null }),
      (failure: unknown) => ({ result: null, error: stableErrorCode(failure) })
    );
    if (round.current === mine) setState({ text, ...done, loading: false });
  };

  // Uma ação aberta daqui (contato registrado, caso resolvido) muda o resultado que ficou embaixo.
  useReloadOnChange(() => {
    if (state.result) void run(state.text, true);
  });

  return {
    ...state,
    search: (text: string) => void run(text, false),
    clear: () => {
      round.current += 1;
      setState(NOTHING);
    },
  };
}
