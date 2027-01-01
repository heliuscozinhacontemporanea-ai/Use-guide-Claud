import { useCallback } from 'react';
import { toast } from 'sonner';
import { afterSheetsClose } from '../../../ui/components/sheet/useSheetHistory';
import { caseworkPages } from '../components/caseworkPages';
import type { CaseDetail } from '../types/casework';
import { runCaseAction } from './runCaseAction';

/**
 * Envia a decisão de uma página, avisa e volta para o atendimento; se o caso foi para uma fila que a
 * pessoa não vê, fecha também a página dele. `depth`: quantas páginas de decisão estão sobre o atendimento.
 */
export function useFinishDecision(id: string, depth = 1) {
  return useCallback(
    async (action: () => Promise<CaseDetail | null>, done: string | (() => string)) => {
      const visible = await runCaseAction(id, action);
      toast.success(typeof done === 'string' ? done : done());
      // A folha da senha sai do histórico antes; senão o voltar tira a folha e deixa a página.
      afterSheetsClose(() => caseworkPages.back(visible ? depth : depth + 1));
    },
    [id, depth]
  );
}
