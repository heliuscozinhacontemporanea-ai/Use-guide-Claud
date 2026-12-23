import { type PagedData, usePagedData } from '../../../shared/hooks/usePagedData';
import { listCasesUseCase } from '../application/usecases/listCasesUseCase';
import type { CaseSummary, CaseView } from '../types/casework';
import { useReloadOnChange } from './useReloadOnChange';

const PAGE_SIZE = 20;

export function useCaseList(view: CaseView): PagedData<CaseSummary> {
  const list = usePagedData(view, (cursor) =>
    listCasesUseCase(view, { limit: PAGE_SIZE, ...(cursor ? { cursor } : {}) }).then((page) => ({
      items: page.cases,
      nextCursor: page.nextCursor,
    }))
  );
  useReloadOnChange(list.reload);
  return list;
}
