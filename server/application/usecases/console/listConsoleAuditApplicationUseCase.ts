import {
  type AuditArea,
  type AuditEntry,
  type AuditTarget,
  listAuditEntriesUseCase,
} from '../../../domain/audit';
import {
  getStaffMemberNamesUseCase,
  getStaffTargetLabelsUseCase,
  type StaffActor,
  StaffError,
  type StaffTargetLabel,
  staffAuditAreasOf,
  staffTargetKey,
} from '../../../domain/staff';

export type ConsoleAuditQuery =
  | { scope: 'own'; limit: number; cursor?: string }
  | { scope: 'area'; limit: number; cursor?: string; area?: AuditArea }
  | {
      scope: 'all';
      limit: number;
      cursor?: string;
      area?: AuditArea;
      actorUid?: string;
      target?: AuditTarget;
    };

export interface ConsoleAuditEntryView extends AuditEntry {
  /** Nome de exibição de quem agiu; `null` para quem saiu da equipe. */
  actorName: string | null;
  /** Pessoa, papel e grupo do alvo, no lugar do id (AU1); vazio para alvo sem rótulo. */
  targetLabel: StaffTargetLabel;
}

/**
 * Auditoria no console: as próprias ações (toda pessoa), as da área dos papéis (`audit.read.area`) ou
 * todas (`audit.read.all`, Auditor e Responsável). Entradas nunca são editadas.
 */
export async function listConsoleAuditApplicationUseCase(
  actor: StaffActor,
  query: ConsoleAuditQuery
): Promise<{ entries: ConsoleAuditEntryView[]; nextCursor: string | null }> {
  const page = await listAuditEntriesUseCase(auditQueryFor(actor, query));
  const [names, labels] = await Promise.all([
    getStaffMemberNamesUseCase(page.entries.map((entry) => entry.actor.uid)),
    getStaffTargetLabelsUseCase(page.entries.map((entry) => entry.target)),
  ]);
  return {
    entries: page.entries.map((entry) => ({
      ...entry,
      actorName: names.get(entry.actor.uid) ?? null,
      targetLabel: labels.get(staffTargetKey(entry.target)) ?? {},
    })),
    nextCursor: page.nextCursor,
  };
}

function auditQueryFor(actor: StaffActor, query: ConsoleAuditQuery) {
  const base = { limit: query.limit, cursor: query.cursor };
  if (query.scope === 'own') {
    if (!actor.permissions.has('audit.read.own')) throw forbidden();
    return { ...base, actorUid: actor.member.uid };
  }
  if (query.scope === 'area') {
    if (!actor.permissions.has('audit.read.area')) throw forbidden();
    const allowed = staffAuditAreasOf(actor.member, new Date());
    const areas = query.area ? allowed.filter((area) => area === query.area) : allowed;
    if (areas.length === 0) throw forbidden();
    return { ...base, areas };
  }
  if (!actor.permissions.has('audit.read.all')) throw forbidden();
  return {
    ...base,
    ...(query.actorUid ? { actorUid: query.actorUid } : {}),
    ...(query.target ? { target: query.target } : {}),
    ...(query.area ? { areas: [query.area] } : {}),
  };
}

function forbidden(): StaffError {
  return new StaffError('FORBIDDEN', 'Sem permissão para ver estas entradas da Auditoria.');
}
