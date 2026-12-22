import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Ação à direita da barra do topo (no máximo uma por tela, DESIGN.md §8): ícone, ou o texto do rótulo
 * quando não há ícone (ex.: "Salvar", D33).
 */
export interface StackAction {
  label: string;
  icon?: LucideIcon;
  onClick: () => void;
}

export type StackPageWidth = 'form' | 'content';

/** Uma tela da pilha, da primeira (raiz) à de cima. */
export interface StackEntry {
  key: string;
  /** Título centralizado na barra fixa. Sem título e com `navBar: false`, a tela usa o cabeçalho próprio. */
  title?: string;
  action?: StackAction;
  /** A tela usa a barra do topo fixa da folha (D33). */
  navBar: boolean;
  /**
   * Largura no computador (DESIGN.md §4): `form` para formulário e lista de ações, `content` para tela
   * com cartões lado a lado. Sem ela, a tela ocupa a largura toda da folha.
   */
  width?: StackPageWidth;
  /** Tela com o próprio topo e recuo (ex.: a raiz do painel): sem o espaço da barra nem margens. */
  bare?: boolean;
  render: () => ReactNode;
}
