import {
  Activity,
  House,
  Inbox,
  type LucideIcon,
  ScrollText,
  Search,
  UsersRound,
  Wallet,
} from 'lucide-react';

export type ConsoleToolId =
  'inicio' | 'casos' | 'busca' | 'financeiro' | 'sistema' | 'equipe' | 'auditoria';

export interface ConsoleTool {
  id: ConsoleToolId;
  path: string;
  icon: LucideIcon;
  /** Sem nenhuma destas, a ferramenta some do trilho e dos ladrilhos, e o link mostra o EN5. */
  anyOf: readonly string[] | null;
}

/** Quem trabalha com casos: o atendimento e, nas falhas do app, a Operação técnica (D54). */
export const CASE_PERMISSIONS: readonly string[] = ['case.read', 'incident.manage'];

/** Ferramentas das fases 0 e 1 (D44, D54, D56), na ordem dos ladrilhos e do trilho. */
export const CONSOLE_TOOLS: readonly ConsoleTool[] = [
  { id: 'inicio', path: '/', icon: House, anyOf: null },
  { id: 'casos', path: '/casos', icon: Inbox, anyOf: CASE_PERMISSIONS },
  { id: 'busca', path: '/busca', icon: Search, anyOf: ['record.read'] },
  { id: 'financeiro', path: '/financeiro', icon: Wallet, anyOf: ['reconciliation.read'] },
  { id: 'sistema', path: '/sistema', icon: Activity, anyOf: ['ops.read'] },
  { id: 'equipe', path: '/equipe', icon: UsersRound, anyOf: ['staff.read'] },
  { id: 'auditoria', path: '/auditoria', icon: ScrollText, anyOf: ['audit.read.own'] },
];

export function consoleToolOf(pathname: string): ConsoleTool | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return CONSOLE_TOOLS.find((tool) => tool.path === path) ?? null;
}

export function canOpenTool(tool: ConsoleTool, permissions: ReadonlySet<string>): boolean {
  return tool.anyOf === null || tool.anyOf.some((permission) => permissions.has(permission));
}
