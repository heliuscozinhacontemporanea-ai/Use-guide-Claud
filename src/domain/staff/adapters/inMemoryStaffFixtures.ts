import type {
  ConsoleMe,
  StaffGrantView,
  StaffGroupView,
  StaffInviteView,
  StaffMemberView,
  StaffRoleId,
  StaffRoleView,
} from '../types/staffConsole';

/** Dados de teste da API do console (AGENTS.md §2.2 item 7): só os testes importam este arquivo. */
export const STAFF_FIXTURE_AT = '2026-12-08T12:00:00.000Z';
export function staffMemberView(overrides: Partial<StaffMemberView> = {}): StaffMemberView {
  return {
    uid: 'staff-lia',
    displayName: 'Lia S.',
    workEmail: 'lia@useguide.test',
    status: 'active',
    isOwner: false,
    orgId: 'useguide',
    grants: [],
    onboarding: {
      confidentialityAcceptedAt: STAFF_FIXTURE_AT,
      confidentialityVersion: 1,
      lgpdTrainingAt: STAFF_FIXTURE_AT,
      lgpdTrainingVersion: 1,
      roleTrainings: {},
      declarationsAt: STAFF_FIXTURE_AT,
    },
    declaredAccounts: 0,
    invitedBy: 'staff-owner',
    createdAt: STAFF_FIXTURE_AT,
    activatedAt: STAFF_FIXTURE_AT,
    offboardedAt: null,
    ...overrides,
  };
}

export function staffGroupView(overrides: Partial<StaffGroupView> = {}): StaffGroupView {
  return {
    id: 'group-0',
    name: 'Atendimento pt-BR',
    roleId: 'support1',
    scope: { queues: [], locales: ['pt-BR'], destinations: [] },
    ownerUid: 'staff-owner',
    orgId: 'useguide',
    createdBy: 'staff-owner',
    createdAt: STAFF_FIXTURE_AT,
    updatedAt: STAFF_FIXTURE_AT,
    ...overrides,
  };
}

export function staffGrantView(overrides: Partial<StaffGrantView> = {}): StaffGrantView {
  return {
    id: 'grant-pending',
    uid: 'staff-lia',
    groupId: 'group-0',
    roleId: 'support1',
    status: 'pending',
    proposedBy: 'staff-owner',
    proposedAt: STAFF_FIXTURE_AT,
    reason: 'newMember',
    decidedBy: null,
    decidedAt: null,
    approvalMode: null,
    approvalDeadline: '2026-12-09T12:00:00.000Z',
    endsAt: null,
    reviewedAt: null,
    replacesGrantId: null,
    endedBy: null,
    endedAt: null,
    ...overrides,
  };
}

export function staffInviteView(overrides: Partial<StaffInviteView> = {}): StaffInviteView {
  return {
    id: 'invite-0',
    workEmail: 'rui@atende.com.br',
    groupId: 'group-0',
    roleId: 'support1',
    endsAt: null,
    status: 'pending',
    invitedBy: 'staff-owner',
    createdAt: STAFF_FIXTURE_AT,
    expiresAt: '2026-12-11T12:00:00.000Z',
    acceptedAt: null,
    ...overrides,
  };
}

/** A própria pessoa recém-convidada, com um grupo de Atendimento 1 e nada do primeiro acesso feito. */
export function staffConsoleMe(roleIds: StaffRoleId[] = ['support1']): ConsoleMe {
  return {
    member: staffMemberView({
      status: 'onboarding',
      grants: roleIds.map((roleId, index) => ({
        grantId: `grant-${index}`,
        roleId,
        groupId: `group-${index}`,
        scope: { queues: [], locales: ['pt-BR'], destinations: [] },
        since: STAFF_FIXTURE_AT,
        endsAt: null,
        reviewedAt: null,
        trainedAt: null,
      })),
      onboarding: {
        confidentialityAcceptedAt: null,
        confidentialityVersion: null,
        lgpdTrainingAt: null,
        lgpdTrainingVersion: null,
        roleTrainings: {},
        declarationsAt: null,
      },
      activatedAt: null,
    }),
    permissions: [],
    firstAccessComplete: false,
    onboardingDone: {
      confidentiality: false,
      lgpdTraining: false,
      declarations: false,
      roleTrainings: Object.fromEntries(roleIds.map((roleId) => [roleId, false])),
    },
    onboardingVersions: { confidentiality: 1, lgpdTraining: 1, roleTraining: 1 },
    declaredUsernames: [],
    groups: roleIds.map((roleId, index) => ({
      ...staffGroupView({ id: `group-${index}`, roleId }),
      ownerName: 'Elisa T.',
    })),
  };
}

/** Papel de Atendimento 1 como o servidor descreve (treinamento do papel). */
export function staffRoleView(id: StaffRoleId = 'support1'): StaffRoleView {
  return {
    id,
    layer: 1,
    permissions: ['case.read', 'case.reply'],
    proposer: 'groupOwner',
    approver: null,
    training: 'role',
    forwardsTo: ['support2', 'owner'],
  };
}
