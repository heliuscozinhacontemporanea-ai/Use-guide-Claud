import { useEffect, useRef } from 'react';
import { useCaseworkStore } from '../stores/useCaseworkStore';

/** Lê de novo depois de cada ação da equipe; a primeira leitura é de quem usa. */
export function useReloadOnChange(reload: () => void): void {
  const changes = useCaseworkStore((state) => state.changes);
  const seen = useRef(changes);
  const latest = useRef(reload);
  latest.current = reload;
  useEffect(() => {
    if (seen.current === changes) return;
    seen.current = changes;
    latest.current();
  }, [changes]);
}
