import { createSharedResource, useSharedResource } from '../../../shared/hooks/sharedResource';
import { listCasesUseCase } from '../application/usecases/listCasesUseCase';
import type { CaseSummary } from '../types/casework';
import { useReloadOnChange } from './useReloadOnChange';

/** O selo não precisa passar disto. */
const LIMIT = 50;

const mine = createSharedResource(() =>
  listCasesUseCase('mine', { limit: LIMIT }).then((page) =>
    page.cases.filter((item) => item.state === 'claimed')
  )
);

/**
 * Casos que pedem a pessoa agora, do prazo mais curto para o mais longo: com ela e sem esperar resposta de
 * ninguém. `uid` nulo não lê (o papel não trabalha com casos).
 */
export function useMyOpenCases(uid: string | null): readonly CaseSummary[] {
  const { data } = useSharedResource(mine, uid);
  useReloadOnChange(() => {
    if (uid) void mine.refresh(uid);
  });
  return data ?? [];
}
