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
