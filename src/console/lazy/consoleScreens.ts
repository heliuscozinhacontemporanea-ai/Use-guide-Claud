import { lazyNamed } from '../../ui/lazy/lazyNamed';
import { prefetchChunk } from '../../ui/lazy/loadChunk';
import type { ConsoleToolId } from '../shell/consoleTools';

/**
 * Telas do console baixadas sob demanda (DESIGN.md P11). No arquivo inicial ficam só a entrada, a
 * casca, o Início e o EN5: convite, primeiro acesso e Antes de começar abrem uma vez; Equipe e
 * Auditoria só para quem tem o papel.
 */
const loadInvite = () => import('./entries/invite');
const loadFirstAccess = () => import('./entries/firstAccess');
const loadBefore = () => import('./entries/before');
const loadTeamTool = () => import('./entries/teamTool');
const loadAuditTool = () => import('./entries/auditTool');

export const StaffAcceptInviteScreen = lazyNamed(loadInvite, 'StaffAcceptInviteScreen');
export const StaffFirstAccessScreen = lazyNamed(loadFirstAccess, 'StaffFirstAccessScreen');
export const StaffBeforeStartScreen = lazyNamed(loadBefore, 'StaffBeforeStartScreen');
export const StaffTeamRoot = lazyNamed(loadTeamTool, 'StaffTeamRoot');
export const AuditToolContent = lazyNamed(loadAuditTool, 'AuditToolContent');

const TOOL_LOADERS: Partial<Record<ConsoleToolId, () => Promise<unknown>>> = {
  equipe: loadTeamTool,
  auditoria: loadAuditTool,
};

/** Baixa a ferramenta ao passar o mouse, tocar ou focar no atalho, antes do clique (DESIGN.md P12). */
export function prefetchConsoleTool(id: ConsoleToolId): void {
  const load = TOOL_LOADERS[id];
  if (load) prefetchChunk(load);
}
