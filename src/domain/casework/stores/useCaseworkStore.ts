import { create } from 'zustand';
import type { CaseDetail } from '../types/casework';

interface OpenCase {
  data: CaseDetail | null;
  error: string | null;
  /** Páginas mostrando este atendimento; na última que fecha, ele sai da memória. */
  views: number;
}

interface CaseworkState {
  cases: Record<string, OpenCase>;
  /** Sobe a cada ação da equipe: listas, selo e ficha leem de novo. */
  changes: number;
  open: (id: string) => void;
  close: (id: string) => void;
  put: (detail: CaseDetail) => void;
  fail: (id: string, error: string) => void;
  changed: () => void;
}

/**
 * Atendimentos abertos agora. A página do atendimento lê do servidor uma vez, porque cada leitura fica na
 * Auditoria (§7.10 A09); as páginas de decisão usam o que já está aqui.
 */
export const useCaseworkStore = create<CaseworkState>()((set) => {
  const update = (id: string, change: (entry: OpenCase) => OpenCase | null) =>
    set((state) => {
      const entry = state.cases[id];
      if (!entry) return state;
      const next = change(entry);
      const { [id]: _closed, ...rest } = state.cases;
      return { cases: next ? { ...rest, [id]: next } : rest };
    });
  return {
    cases: {},
    changes: 0,
    open: (id) =>
      set((state) => {
        const entry = state.cases[id] ?? { data: null, error: null, views: 0 };
        return { cases: { ...state.cases, [id]: { ...entry, views: entry.views + 1 } } };
      }),
    close: (id) =>
      update(id, (entry) => (entry.views > 1 ? { ...entry, views: entry.views - 1 } : null)),
    put: (detail) => update(detail.id, (entry) => ({ ...entry, data: detail, error: null })),
    fail: (id, error) => update(id, (entry) => ({ ...entry, error })),
    changed: () => set((state) => ({ changes: state.changes + 1 })),
  };
});
