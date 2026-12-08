import { House, type LucideIcon, ScrollText, UsersRound } from 'lucide-react';

export type ConsoleToolId = 'inicio' | 'equipe' | 'auditoria';

export interface ConsoleTool {
  id: ConsoleToolId;
  path: string;
  icon: LucideIcon;
  /** Sem esta permissão a ferramenta some do trilho e dos ladrilhos, e o link mostra o EN5. */
  permission: string | null;
}

/** Ferramentas da fase 0 (D44), na ordem dos ladrilhos e do trilho. */
export const CONSOLE_TOOLS: readonly ConsoleTool[] = [
  { id: 'inicio', path: '/', icon: House, permission: null },
  { id: 'equipe', path: '/equipe', icon: UsersRound, permission: 'staff.read' },
  { id: 'auditoria', path: '/auditoria', icon: ScrollText, permission: 'audit.read.own' },
];

export function consoleToolOf(pathname: string): ConsoleTool | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return CONSOLE_TOOLS.find((tool) => tool.path === path) ?? null;
}

export function canOpenTool(tool: ConsoleTool, permissions: ReadonlySet<string>): boolean {
  return tool.permission === null || permissions.has(tool.permission);
}
