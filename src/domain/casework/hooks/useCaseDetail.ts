import { useEffect } from 'react';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { getCaseUseCase } from '../application/usecases/getCaseUseCase';
import { useCaseworkStore } from '../stores/useCaseworkStore';
import type { CaseDetail } from '../types/casework';
import { oncePending } from '../utils/oncePending';

export async function loadCase(id: string): Promise<void> {
  try {
    const detail = await oncePending(`case:${id}`, () => getCaseUseCase(id));
    useCaseworkStore.getState().put(detail);
  } catch (failure) {
    useCaseworkStore.getState().fail(id, stableErrorCode(failure));
  }
}

/** Abre o atendimento: lê uma vez e acompanha o que as ações mudarem. */
export function useCaseDetail(id: string): {
  supportCase: CaseDetail | null;
  error: string | null;
  retry: () => void;
} {
  const entry = useCaseworkStore((state) => state.cases[id]);
  useEffect(() => {
    const { open, close } = useCaseworkStore.getState();
    open(id);
    void loadCase(id);
    return () => close(id);
  }, [id]);
  return {
    supportCase: entry?.data ?? null,
    error: entry?.data ? null : (entry?.error ?? null),
    retry: () => void loadCase(id),
  };
}

/** O atendimento que a página de baixo já abriu, sem outra leitura. */
export function useOpenCase(id: string): CaseDetail | null {
  return useCaseworkStore((state) => state.cases[id]?.data ?? null);
}
