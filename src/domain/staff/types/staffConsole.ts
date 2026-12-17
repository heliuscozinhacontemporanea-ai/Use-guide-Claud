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
    /** Quando passou a valer. */
    since: string;
    /** Fim do acesso temporário; `null` = sem data de fim (D45). */
    endsAt: string | null;
    /** Última vez que alguém manteve na revisão. */
    reviewedAt: string | null;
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
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  /** "Sem quem cuida", calculado pelo servidor na lista e na página do grupo (D46); `null` = tem. */
  ownerGap?: StaffOwnerGapView | null;
}

/** Por que o dono gravado não pode mais cuidar do grupo (D46 regra 6). */
export interface StaffOwnerGapView {
  cause:
    | 'temporaryEnded'
    | 'notReviewed'
    | 'roleTraining'
    | 'roleEnded'
    | 'firstAccess'
    | 'offboarded'
    | 'other';
  roleId: StaffRoleId | null;
  at: string | null;
}

/** De quem são os grupos a passar: quem sai, quem perde o papel ou nenhum (escolher quem cuida). */
export type StaffHandoverSubject = { uid: string } | { grantId: string } | Record<string, never>;

/** Quem pode passar a cuidar: o papel que permite ou o Responsável (`roleId` nulo). */
export interface StaffOwnerCandidateView {
  uid: string;
  displayName: string | null;
  roleId: StaffRoleId | null;
  isOwner: boolean;
}

/** A escolha do novo dono (EQ3b, EQ3c, EQ11b, EQ5b), decidida pelo servidor com as mesmas regras. */
export interface StaffHandoverView {
  groups: Array<{ id: string; name: string; roleId: StaffRoleId; people: number }>;
  candidates: StaffOwnerCandidateView[];
}

/** Quem passa a cuidar de cada grupo: id do grupo → uid. */
export type StaffGroupOwnerChoices = Record<string, string>;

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
  /** Acesso temporário escolhido no convite. */
  endsAt: string | null;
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
  /** Fim do acesso temporário (23h59 de Brasília do dia escolhido); `null` = sem data de fim. */
  endsAt: string | null;
  reviewedAt: string | null;
  /** Concessão temporária que esta prorroga. */
  replacesGrantId: string | null;
  /** `null` com `endedAt`: terminou sozinha (revisão não feita ou "Até" passado). */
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
/** Motivos que a revisão trimestral grava: "Manter" e o fim sozinho (D45). */
export const GRANT_REVIEW_REASONS = ['stillNeeded', 'notReviewed'] as const;

/** Motivo da lista e nota opcional, que fica só na Auditoria. */
export interface StaffDecision<R extends string> {
  reason: R;
  note?: string;
}

/** Desligar ou tirar o papel leva o novo dono de cada grupo da pessoa (D46). */
export type StaffHandoverDecision<R extends string> = StaffDecision<R> & {
  newOwners: StaffGroupOwnerChoices;
};

export type GrantProposalReason = (typeof GRANT_PROPOSAL_REASONS)[number];
export type GrantRejectionReason = (typeof GRANT_REJECTION_REASONS)[number];
export type GrantApprovalReason = (typeof GRANT_APPROVAL_REASONS)[number];
export type GrantRevocationReason = (typeof GRANT_REVOCATION_REASONS)[number];
export type OffboardingReason = (typeof OFFBOARDING_REASONS)[number];
export type InviteRevocationReason = (typeof INVITE_REVOCATION_REASONS)[number];
export type GrantReviewReason = (typeof GRANT_REVIEW_REASONS)[number];

export type GrantDecisionInput =
  | ({ approve: true } & StaffDecision<GrantApprovalReason>)
  | ({ approve: false } & StaffDecision<GrantRejectionReason>);

export type GrantProposalInput = {
  uid: string;
  groupId: string;
  /** Último dia do acesso temporário ("AAAA-MM-DD", Brasília); sem ele, não tem data de fim. */
  endsOn?: string;
} & StaffDecision<GrantProposalReason>;

export interface StaffInviteInput {
  workEmail: string;
  groupId: string;
  endsOn?: string;
  note?: string;
}

/** Uma pessoa num grupo, na revisão trimestral (EQ11). */
export interface StaffReviewItemView {
  grantId: string;
  uid: string;
  displayName: string | null;
  groupId: string;
  groupName: string;
  roleId: StaffRoleId;
  since: string;
  endsAt: string | null;
  /** Alguém já manteve nesta revisão. */
  kept: boolean;
  trainingCurrent: boolean;
  /** Grupos de que a pessoa cuida graças a este papel; tirar pede o novo dono (D46). */
  ownedGroups: number;
}

/** Revisão de acessos: a aberta (ou `null`), a próxima abertura e quem a pessoa revisa. */
export interface StaffReviewView {
  cycle: { id: string; opensAt: string; closesAt: string } | null;
  nextOpensAt: string;
  items: StaffReviewItemView[];
}

/** O token aparece só aqui, uma vez: o servidor guarda só o HMAC (EQ10b). */
export interface StaffIssuedInvite {
  invite: StaffInviteView;
  token: string;
}
