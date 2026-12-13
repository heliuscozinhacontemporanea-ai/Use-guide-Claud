import type { ConsoleAuditArea } from '../../../shared/i18n/consoleResources';

/** Áreas da Auditoria; a lista e a ordem das pílulas (AU1) ficam com os textos do console. */
export type AuditArea = ConsoleAuditArea;

/** Quem age quando ninguém da equipe agiu: o fim de um acesso não revisado (D45). */
export const AUDIT_SYSTEM_UID = 'system';

/** Minhas (toda pessoa), da área dos meus papéis (`audit.read.area`) ou todas (`audit.read.all`). */
export type AuditScope = 'own' | 'area' | 'all';

/**
 * Uma entrada como a API devolve (AU1, AU2). O alvo vem com pessoa, papel e grupo no lugar do id, nunca
 * com e-mail; `null` é quem saiu da equipe ou o que já foi apagado. O IP chega mascarado.
 */
export interface AuditEntryView {
  id: string;
  at: string;
  /** Até quando a entrada fica guardada (5 anos para decisões, 1 ano para leituras). */
  expireAt: string;
  retention: 'decision' | 'read';
  actor: { uid: string; name: string | null; isOwner: boolean; roleIds: string[] };
  /** Código estável da ação (ex.: `staff.grant.approve`), traduzido na tela. */
  action: string;
  area: AuditArea;
  target: {
    type: string;
    id: string;
    /** Quem é a pessoa do alvo, para não repetir quem agiu (AU1). */
    personUid?: string | null;
    personName?: string | null;
    roleId?: string;
    groupName?: string | null;
  };
  reason: string | null;
  note: string | null;
  flags: string[];
  origin: { ip: string | null; session: string | null; device: string | null } | null;
  requestId: string | null;
}

export interface AuditPageView {
  entries: AuditEntryView[];
  nextCursor: string | null;
}

export interface AuditListQuery {
  scope: AuditScope;
  area?: AuditArea;
  cursor?: string;
}
