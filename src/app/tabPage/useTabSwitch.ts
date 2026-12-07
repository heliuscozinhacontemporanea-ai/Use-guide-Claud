import { useState } from 'react';
import type { NavTab } from '../../shared/constants/navigation';

/**
 * A página nova veio de outra aba da barra inferior: o conteúdo troca na hora, sem esmaecer
 * (DESIGN.md §9.1). Vale da troca de página até a seguinte, porque a página que sai e a que entra
 * (montada depois, no `AnimatePresence` em "wait") precisam saber disso.
 */
export function useTabSwitch(pageKey: string, tab: NavTab | null): boolean {
  const [last, setLast] = useState({ pageKey, tab, switched: false });
  if (last.pageKey === pageKey) return last.switched;
  const switched = last.tab !== null && tab !== null && last.tab !== tab;
  setLast({ pageKey, tab, switched });
  return switched;
}
