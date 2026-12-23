import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { listMySupportCasesUseCase } from '../application/usecases/listMySupportCasesUseCase';
import { MySupportCasesContext, type MySupportCasesState } from '../hooks/mySupportCasesContext';
import type { SupportCase } from '../types/supportCase';

/** Busca os atendimentos da pessoa uma vez para todas as compras da tela. */
export function MySupportCasesProvider({ children }: { children: ReactNode }) {
  const [cases, setCases] = useState<SupportCase[]>([]);
  const [status, setStatus] = useState<MySupportCasesState['status']>('loading');
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` só pede a lista de novo.
  useEffect(() => {
    let active = true;
    setStatus('loading');
    listMySupportCasesUseCase()
      .then((list) => {
        if (!active) return;
        setCases(list);
        setStatus('ready');
      })
      .catch(() => active && setStatus('error'));
    return () => {
      active = false;
    };
  }, [attempt]);

  const keep = useCallback(
    (supportCase: SupportCase) =>
      setCases((current) => [
        supportCase,
        ...current.filter((candidate) => candidate.id !== supportCase.id),
      ]),
    []
  );
  const reload = useCallback(() => setAttempt((current) => current + 1), []);
  const value = useMemo(() => ({ cases, status, keep, reload }), [cases, status, keep, reload]);
  return <MySupportCasesContext.Provider value={value}>{children}</MySupportCasesContext.Provider>;
}
