import type { Locale } from '../../../shared/i18n/locale';

/** Respostas da API do console (`/api/console`), espelho das views do servidor (§7.9 regra 4). */
export type StaffRoleId =
  | 'support1'
  | 'moderation'
  | 'catalogEditor'
  | 'support2'
  | 'trustAnalyst'
  | 'financeAnalyst'
  | 'partnerships'
  | 'supportLead'
  | 'trustLead'
  | 'financeApprover'
  | 'partnershipsLead'
  | 'catalogLead'
  | 'communicationsLead'
  | 'accessAdmin'
  | 'privacy'
  | 'legal'
  | 'auditor'
  | 'data'
  | 'opsEngineer'
  | 'quality'
  | 'planning'
  | 'communications';

export interface StaffScopeView {
  queues: string[];
  locales: Locale[];
  destinations: string[];
}

export type StaffMemberStatus = 'onboarding' | 'active' | 'offboarded';

export interface StaffCompletionView {
  at: string | null;
  version: number | null;
}

export interface StaffMemberView {
  uid: string;
  displayName: string | null;
  workEmail: string | null;
  status: StaffMemberStatus;
  isOwner: boolean;
  orgId: string;
  grants: Array<{
    grantId: string;
    roleId: StaffRoleId;
    groupId: string;
    scope: StaffScopeView;
    expiresAt: string;
    trainedAt: string | null;
  }>;
  onboarding: {
    confidentialityAcceptedAt: string | null;
    confidentialityVersion: number | null;
    lgpdTrainingAt: string | null;
    lgpdTrainingVersion: number | null;
    roleTrainings: Partial<Record<StaffRoleId, StaffCompletionView>>;
    declarationsAt: string | null;
  };
  declaredAccounts: number;
  invitedBy: string | null;
  createdAt: string;
  activatedAt: string | null;
  offboardedAt: string | null;
}

export interface StaffGroupView {
  id: string;
  name: string;
  roleId: StaffRoleId;
  scope: StaffScopeView;
  ownerUid: string;
  orgId: string;
  validityDays: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface OnboardingVersions {
  confidentiality: number;
  lgpdTraining: number;
  roleTraining: number;
}

/** Passos do primeiro acesso em dia, decididos pelo servidor (validade de 12 meses inclusa). */
export interface OnboardingDone {
  confidentiality: boolean;
  lgpdTraining: boolean;
  declarations: boolean;
  roleTrainings: Partial<Record<StaffRoleId, boolean>>;
}

/** A própria pessoa (EN4, EN6): permissões, passos do primeiro acesso e os grupos dela. */
export interface ConsoleMe {
  member: StaffMemberView;
  permissions: string[];
  firstAccessComplete: boolean;
  onboardingDone: OnboardingDone;
  onboardingVersions: OnboardingVersions;
  declaredUsernames: string[];
  groups: Array<StaffGroupView & { ownerName: string | null }>;
}

export type OnboardingStep =
  | { step: 'confidentiality'; version: number }
  | { step: 'lgpdTraining'; version: number }
  | { step: 'roleTraining'; version: number; roleId: StaffRoleId };

/** Página do console que aceita o convite; o token vai depois do `#`, que não chega ao servidor. */
export const STAFF_INVITE_PATH = '/convite';

/** Destinos que um grupo pode cobrir (escopo); espelho de `DESTINATIONS` do servidor, por teste. */
export const STAFF_DESTINATIONS = ['jericoacoara', 'prea', 'barrinha-de-baixo'] as const;

/** Validades de concessão que um grupo oferece (EQ5b); nunca acima da do papel. */
export const STAFF_GROUP_VALIDITY_DAYS = [30, 90, 180] as const;

/** LGPD e treinamento de cada papel valem 365 dias; o termo só muda de versão (espelho do servidor). */
export const STAFF_TRAINING_VALIDITY_DAYS = 365;

export type StaffGrantProposer = 'groupOwner' | 'accessAdmin' | 'owner';
export type StaffGrantApprover = 'accessAdmin' | 'owner' | 'accessAdminOrOwner';

export interface StaffRoleView {
  id: StaffRoleId;
  layer: 1 | 2 | 3 | 4;
  permissions: string[];
  proposer: StaffGrantProposer;
  approver: StaffGrantApprover | null;
  validityDays: number;
  training: 'role' | 'leader' | 'lgpdAdvanced';
  forwardsTo: Array<StaffRoleId | 'owner'>;
}

export interface StaffPage<T> {
  items: T[];
  nextCursor: string | null;
}

/** `expired` não é gravado: o servidor calcula pelo prazo de 72 h. */
export type StaffInviteStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

/** Convite (EQ10c): o e-mail só aparece para quem cuida de convites; o token, só na criação. */
export interface StaffInviteView {
  id: string;
  workEmail: string | null;
  groupId: string;
  roleId: StaffRoleId;
  status: StaffInviteStatus;
  invitedBy: string;
  createdAt: string;
  expiresAt: string;
  acceptedAt: string | null;
}

export type StaffGrantStatus = 'pending' | 'active' | 'rejected' | 'revoked' | 'expired';

/** Concessão de papel (EQ3, EQ9): proposta, ativa ou encerrada. */
export interface StaffGrantView {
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
  approvalMode: 'secondPerson' | 'selfStepUp' | null;
  /** Prazo de 24 h da proposta; vencida, volta para quem propôs. */
  approvalDeadline: string | null;
  expiresAt: string | null;
  endedBy: string | null;
  endedAt: string | null;
  /** Quem pergunta pode aprovar ou recusar esta proposta agora. */
  canDecide?: boolean;
}

/** Um filtro por vez: cada um tem o próprio índice no servidor. */
export type StaffGrantFilter = { status: StaffGrantStatus } | { uid: string } | { groupId: string };

export interface StaffGroupInput {
  name: string;
  roleId: StaffRoleId;
  scope: StaffScopeView;
  ownerUid: string;
  validityDays: number;
}

export type StaffGroupPatch = Partial<Omit<StaffGroupInput, 'roleId'>>;

/**
 * Motivos de lista fechada das decisões de acesso (AGENTS.md §7.10 A09), na ordem das pílulas. Espelho
 * do servidor, conferido por teste de paridade.
 */
export const GRANT_PROPOSAL_REASONS = [
  'newMember',
  'roleChange',
  'coverage',
  'project',
  'other',
] as const;
export const GRANT_REJECTION_REASONS = [
  'notNeeded',
  'insufficientJustification',
  'separationOfDuties',
  'other',
] as const;
export const GRANT_APPROVAL_REASONS = ['justified', 'other'] as const;
export const GRANT_REVOCATION_REASONS = [
  'roleChange',
  'leftGroup',
  'noLongerNeeded',
  'security',
  'policyViolation',
  'other',
] as const;
export const OFFBOARDING_REASONS = [
  'leftCompany',
  'contractEnded',
  'security',
  'policyViolation',
  'other',
] as const;
export const INVITE_REVOCATION_REASONS = ['wrongEmail', 'notNeeded', 'security', 'other'] as const;

/** Motivo da lista e nota opcional, que fica só na Auditoria. */
export interface StaffDecision<R extends string> {
  reason: R;
  note?: string;
}

export type GrantProposalReason = (typeof GRANT_PROPOSAL_REASONS)[number];
export type GrantRejectionReason = (typeof GRANT_REJECTION_REASONS)[number];
export type GrantApprovalReason = (typeof GRANT_APPROVAL_REASONS)[number];
export type GrantRevocationReason = (typeof GRANT_REVOCATION_REASONS)[number];
export type OffboardingReason = (typeof OFFBOARDING_REASONS)[number];
export type InviteRevocationReason = (typeof INVITE_REVOCATION_REASONS)[number];

export type GrantDecisionInput =
  | ({ approve: true } & StaffDecision<GrantApprovalReason>)
  | ({ approve: false } & StaffDecision<GrantRejectionReason>);

export type GrantProposalInput = {
  uid: string;
  groupId: string;
} & StaffDecision<GrantProposalReason>;

export interface StaffInviteInput {
  workEmail: string;
  groupId: string;
  note?: string;
}

/** O token aparece só aqui, uma vez: o servidor guarda só o HMAC (EQ10b). */
export interface StaffIssuedInvite {
  invite: StaffInviteView;
  token: string;
}
