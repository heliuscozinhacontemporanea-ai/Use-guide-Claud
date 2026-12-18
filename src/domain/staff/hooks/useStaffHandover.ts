import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import { getStaffGroupOwnersUseCase } from '../application/usecases/getStaffGroupOwnersUseCase';
import type { StaffGroupOwnerChoices, StaffHandoverSubject } from '../types/staffConsole';
import {
  EMPTY_STAFF_HANDOVER,
  mergeStaffHandover,
  staffHandoverChoices,
  staffHandoverKey,
  staffHandoverMissing,
  staffHandoverSubject,
} from '../utils/staffHandover';

/**
 * Quem passa a cuidar dos grupos de quem sai ou perde o papel (EQ3b, EQ3c, EQ11b; D46). Lê a lista do
 * servidor ao abrir; se o servidor recusar porque os grupos mudaram, relê e mantém as escolhas feitas.
 */
export function useStaffHandover(subject: StaffHandoverSubject) {
  const key = staffHandoverKey(subject);
  const prefix = useId();
  const [state, setState] = useState(EMPTY_STAFF_HANDOVER);
  const request = useRef(0);

  const load = useCallback(
    async (conflict: boolean) => {
      request.current += 1;
      const id = request.current;
      setState((previous) => ({ ...previous, loading: true, error: null }));
      try {
        const next = await getStaffGroupOwnersUseCase(staffHandoverSubject(key));
        if (id === request.current) {
          setState((previous) => mergeStaffHandover(previous, next, conflict));
        }
      } catch (failure) {
        if (id === request.current) {
          setState((previous) => ({
            ...previous,
            loading: false,
            error: stableErrorCode(failure),
          }));
        }
      }
    },
    [key]
  );

  useEffect(() => {
    void load(false);
    return () => {
      // Resposta que chega depois de sair da página não muda nada.
      request.current += 1;
    };
  }, [load]);

  const fieldId = (groupId: string) => `${prefix}-owner-${groupId}`;

  const choose = (groupId: string, uid: string) =>
    setState((previous) => ({
      ...previous,
      choices: { ...previous.choices, [groupId]: uid },
      missing: previous.missing.filter((id) => id !== groupId),
    }));

  /** Antes de enviar: cada grupo com quem cuide; o foco vai ao primeiro que falta. */
  const check = (): boolean => {
    if (!state.view || state.loading || state.error) return false;
    const missing = staffHandoverMissing(state);
    setState((previous) => ({ ...previous, missing }));
    const [first] = missing;
    if (first) document.getElementById(fieldId(first))?.focus();
    return missing.length === 0;
  };

  /**
   * Envia com as escolhas. Grupos que mudaram no meio do caminho: relê e não repassa o erro, porque a
   * página já diz o que mudou. Quem foi escolhido e não pode mais cuidar: relê e mostra o erro.
   */
  const run = async (action: (newOwners: StaffGroupOwnerChoices) => Promise<void>) => {
    try {
      await action(staffHandoverChoices(state));
    } catch (failure) {
      const code = stableErrorCode(failure);
      if (code === 'OWNED_GROUPS_CHANGED') {
        await load(true);
        return;
      }
      if (code === 'GROUP_OWNER_INVALID') await load(false);
      throw failure;
    }
  };

  return {
    ...state,
    groups: state.view?.groups ?? [],
    candidates: state.view?.candidates ?? [],
    /** Enviar espera a lista: sem ela, o servidor recusaria quem cuida de grupos. */
    blocked: !state.view || state.loading || state.error !== null,
    fieldId,
    choose,
    check,
    run,
    retry: () => void load(false),
  };
}

export type StaffHandover = ReturnType<typeof useStaffHandover>;
