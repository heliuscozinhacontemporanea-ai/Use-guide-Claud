/**
 * Uma entrada da Auditoria (AGENTS.md §7.10 A09, §7.5; D44). Só cresce: nenhuma entrada é editada. Classe
 * Interna: só o servidor lê e grava. Não guarda PII de terceiros; a nota é escrita por quem decide e fica
 * só no registro.
 */
export const AUDIT_AREAS = [
  'access',
  'support',
  'trust',
  'finance',
  'partners',
  'catalog',
  'communication',
  'privacy',
  'ops',
  'config',
] as const;
export type AuditArea = (typeof AUDIT_AREAS)[number];

/** Decisões, acessos e configuração ficam 5 anos; leituras de ficha, 1 ano (regra 12 da D44). */
export type AuditRetention = 'decision' | 'read';

export const AUDIT_FLAGS = ['noSecondPerson', 'stepUp'] as const;
export type AuditFlag = (typeof AUDIT_FLAGS)[number];

export interface AuditActor {
  uid: string;
  /** Responsável do produto (claim `admin` no locatário da equipe). */
  isOwner: boolean;
  roleIds: string[];
  orgId: string;
}

export interface AuditTarget {
  type: string;
  id: string;
}

export interface AuditEntryInput {
  actor: AuditActor;
  /** Código estável da ação (ex.: `staff.grant.approve`), traduzido na tela. */
  action: string;
  area: AuditArea;
  target: AuditTarget;
  /** Motivo de uma lista fechada, quando a ação é uma decisão. */
  reason?: string;
  note?: string;
  flags?: AuditFlag[];
  requestId?: string;
  retention: AuditRetention;
}

export interface AuditEntry extends AuditEntryInput {
  id: string;
  at: string;
  /** Quando a entrada é apagada (TTL do Firestore). */
  expireAt: string;
}

export interface AuditQuery {
  limit: number;
  cursor?: string;
  actorUid?: string;
  /** Só estas áreas; vazio ou ausente = todas (quem tem `audit.read.all`). */
  areas?: AuditArea[];
  target?: AuditTarget;
}

export interface AuditPage {
  entries: AuditEntry[];
  nextCursor: string | null;
}

export const AUDIT_NOTE_MAX_LENGTH = 500;
export const AUDIT_PAGE_MAX = 50;
