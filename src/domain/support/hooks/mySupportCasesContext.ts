import { createContext, useContext } from 'react';
import type { SupportCase } from '../types/supportCase';

export interface MySupportCasesState {
  cases: SupportCase[];
  status: 'loading' | 'ready' | 'error';
  /** Troca ou acrescenta o atendimento que acabou de mudar, sem baixar a lista de novo. */
  keep: (supportCase: SupportCase) => void;
  reload: () => void;
}

export const MySupportCasesContext = createContext<MySupportCasesState | null>(null);

export function useMySupportCases(): MySupportCasesState {
  const state = useContext(MySupportCasesContext);
  if (!state) throw new Error('useMySupportCases precisa de MySupportCasesProvider.');
  return state;
}
