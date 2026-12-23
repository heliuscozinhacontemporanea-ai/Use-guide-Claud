import type { StaffPermission } from './staffPermissions';
import type { StaffRoleId } from './staffRoles';

/** Quem age nas ações automáticas do console (fim da revisão), na Auditoria. */
export const STAFF_SYSTEM_UID = 'system';

/** Organização padrão: o próprio Use Guide. Fornecedores entram como organizações na fase 6 (ponto 18). */
export const USE_GUIDE_ORG_ID = 'useguide';

/** Nome de exibição na equipe: primeiro nome e inicial (proposta, seção 8.4), sem marcação. */
export const STAFF_DISPLAY_NAME_PATTERN = /^\p{L}[\p{L} .'-]*$/u;
export const STAFF_DISPLAY_NAME_MAX = 40;

/** Até onde o papel vale (proposta seção 4.1). Vazio = sem restrição naquele eixo. */
export interface StaffScope {
  queues: string[];
  locales: string[];
  destinations: string[];
}

export type StaffMemberStatus = 'onboarding' | 'active' | 'offboarded';

/**
 * Versão vigente de cada texto do primeiro acesso. Texto novo sobe a versão, e quem fez a anterior faz de
 * novo. Os textos ficam nas traduções do console.
 */
export const STAFF_ONBOARDING_VERSIONS = {
  confidentiality: 1,
  lgpdTraining: 1,
  roleTraining: 2,
} as const;

/** Treinamentos valem 12 meses (proposta seção 4.3 e EN4). */
export const STAFF_TRAINING_VALIDITY_DAYS = 365;

export interface StaffCompletion {
  at: string;
  version: number;
}

/** O que falta no primeiro acesso (EN3, EN4). A segunda etapa vem do token, não daqui. */
export interface StaffOnboarding {
  confidentiality: StaffCompletion | null;
  lgpdTraining: StaffCompletion | null;
  /** Treinamento feito por papel. */
  roleTrainings: Partial<Record<StaffRoleId, StaffCompletion>>;
  declarationsAt: string | null;
}

/**
 * Concessão efetiva, copiada no documento da pessoa para o `requireStaff` ler uma vez só. As datas
 * bastam para saber se ela ainda vale: o fim do acesso temporário e a revisão trimestral (D45).
 */
export interface EffectiveGrant {
  grantId: string;
  roleId: StaffRoleId;
  groupId: string;
  scope: StaffScope;
  /** Quando passou a valer. */
  since: string;
  /** Fim do acesso temporário; `null` = sem data de fim. */
  endsAt: string | null;
  /** Última vez que alguém manteve a concessão na revisão. */
  reviewedAt: string | null;
}

/**
 * Pessoa da equipe (`staffMembers/{uid}`). Classe Confidencial (e-mail de trabalho) e Interna. Ao desligar,
 * o e-mail e o nome saem; fica o uid, que a Auditoria usa.
 */
export interface StaffMember {
  uid: string;
  orgId: string;
  /** Responsável do produto: espelha a claim `admin`, e os dois são gravados pelo mesmo script (regra 1). */
  isOwner: boolean;
  /** Primeiro nome e inicial (proposta seção 8.4). */
  displayName: string | null;
  workEmail: string | null;
  status: StaffMemberStatus;
  onboarding: StaffOnboarding;
  /** uids de contas do app que a pessoa declarou como dela (conflito de interesse, §7.11). */
  declaredAccountUids: string[];
  grants: EffectiveGrant[];
  invitedBy: string | null;
  createdAt: string;
  activatedAt: string | null;
  offboardedAt: string | null;
}

export interface StaffGroup {
  id: string;
  name: string;
  roleId: StaffRoleId;
  scope: StaffScope;
  ownerUid: string;
  orgId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type StaffGrantStatus = 'pending' | 'active' | 'rejected' | 'revoked' | 'expired';
export type StaffApprovalMode = 'none' | 'secondPerson' | 'selfStepUp';

/**
 * Concessão (`staffGrants/{id}`): uma pessoa num grupo, com quem propôs e quem aprovou. Sem data de fim
 * por padrão; a revisão trimestral confirma ou tira (D45).
 */
export interface StaffGrant {
  id: string;
  uid: string;
  groupId: string;
  roleId: StaffRoleId;
  status: StaffGrantStatus;
  proposedBy: string;
  proposedAt: string;
  reason: string;
  decidedBy: string | null;
  decidedAt: string | null;
  approvalMode: StaffApprovalMode | null;
  /** Prazo para aprovar a proposta (24 h); vencido, a proposta volta para quem propôs. */
  approvalDeadline: string | null;
  /** Fim do acesso temporário (23h59 de Brasília do dia escolhido); `null` = sem data de fim. */
  endsAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  /** Concessão temporária que esta prorroga: termina quando esta passa a valer. */
  replacesGrantId: string | null;
  /** `null` com `endedAt`: terminou sozinha (revisão não feita). */
  endedBy: string | null;
  endedAt: string | null;
}

export type StaffInviteStatus = 'pending' | 'accepted' | 'revoked';

/**
 * Convite (`staffInvites/{id}`, EQ10): link de uso único por 72 h, para um grupo; guarda só o HMAC do
 * token (§7.7). O nome a pessoa escreve no primeiro acesso. O e-mail sai do convite no aceite: dali em
 * diante só a ficha da pessoa o guarda, e o desligamento o apaga de lá (§7.5). Todo convite é apagado
 * em `purgeAt` pela política de TTL do Firestore, aceito, cancelado ou vencido (D44, fase 0).
 */
export interface StaffInvite {
  id: string;
  tokenHash: string;
  workEmail: string | null;
  orgId: string;
  groupId: string;
  roleId: StaffRoleId;
  /** Acesso temporário escolhido no convite; o convite vence antes, se for o caso. */
  endsAt: string | null;
  status: StaffInviteStatus;
  invitedBy: string;
  createdAt: string;
  expiresAt: string;
  purgeAt: string;
  acceptedUid: string | null;
  acceptedAt: string | null;
}

/** Quem está agindo no console, montado pelo `requireStaff` a cada requisição. */
export interface StaffActor {
  member: StaffMember;
  permissions: ReadonlySet<StaffPermission>;
  /** Papéis que valem agora, sem os que perderam a revisão ou o treinamento. O Responsável tem todos. */
  roleIds: readonly StaffRoleId[];
  /** Entrou há no máximo 5 minutos, com a segunda etapa (aprovação de uma pessoa só, §7.11). */
  recentSecondFactor: boolean;
  /** Entrou há no máximo 1 h, com a segunda etapa (decisão de dinheiro, §7.10 A07). */
  secondFactorForMoney: boolean;
}
