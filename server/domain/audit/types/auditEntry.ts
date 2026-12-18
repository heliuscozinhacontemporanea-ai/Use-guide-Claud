/**
 * Uma entrada da Auditoria (AGENTS.md §7.10 A09, §7.5; D44). Só cresce: nenhuma entrada é editada. Classe
 * Interna: só o servidor lê e grava. Não guarda PII de terceiros; a nota é escrita por quem decide e fica
 * só no registro. O IP de quem agiu (`origin.ip`) é Confidencial: sai do servidor só mascarado.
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

/**
 * Marcas da entrada: sem segunda pessoa, com nova segunda etapa e, na troca de dono do grupo, a tela em
 * que ela aconteceu junto de outra decisão (D46).
 */
export const AUDIT_FLAGS = [
  'noSecondPerson',
  'stepUp',
  'onOffboard',
  'onRoleEnd',
  'onReviewRemove',
] as const;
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

/**
 * De onde veio a ação (decisão 5 da fase 0b): IP inteiro, código da sessão e aparelho (navegador ·
 * sistema, sem versão). Fica pelo mesmo tempo da entrada.
 */
export interface AuditOrigin {
  ip: string | null;
  session: string | null;
  device: string | null;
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
  origin?: AuditOrigin;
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
/** Tamanhos da origem: IPv6 por extenso tem até 45 caracteres; a sessão, 16. */
export const AUDIT_ORIGIN_LIMITS = { ip: 45, session: 16, device: 60 } as const;
export const AUDIT_PAGE_MAX = 50;
