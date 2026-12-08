import type { StaffConsoleApiPort } from '../ports/staffConsoleApiPort';
import type {
  ConsoleMe,
  OnboardingStep,
  StaffMemberView,
  StaffRoleId,
  StaffRoleView,
} from '../types/staffConsole';
import { StaffSessionError } from '../types/staffSession';

const AT = '2026-12-08T12:00:00.000Z';

/** A própria pessoa recém-convidada, com um grupo de Atendimento 1 e nada do primeiro acesso feito. */
export function staffConsoleMe(roleIds: StaffRoleId[] = ['support1']): ConsoleMe {
  return {
    member: {
      uid: 'staff-lia',
      displayName: 'Lia S.',
      workEmail: 'lia@useguide.test',
      status: 'onboarding',
      isOwner: false,
      orgId: 'useguide',
      grants: roleIds.map((roleId, index) => ({
        grantId: `grant-${index}`,
        roleId,
        groupId: `group-${index}`,
        scope: { queues: [], locales: ['pt-BR'], destinations: [] },
        expiresAt: '2027-06-06T12:00:00.000Z',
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
      declaredAccounts: 0,
      invitedBy: 'staff-owner',
      createdAt: AT,
      activatedAt: null,
      offboardedAt: null,
    },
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
      id: `group-${index}`,
      name: 'Atendimento pt-BR',
      roleId,
      scope: { queues: [], locales: ['pt-BR'], destinations: [] },
      ownerUid: 'staff-owner',
      orgId: 'useguide',
      validityDays: 180,
      createdBy: 'staff-owner',
      createdAt: AT,
      updatedAt: AT,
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
    validityDays: 180,
    training: 'role',
    forwardsTo: ['support2', 'owner'],
  };
}

/**
 * API do console em memória, só para testes (AGENTS.md §2.2 item 7): os passos do primeiro acesso mudam a
 * própria pessoa como o servidor faria, e `failNext` faz a próxima chamada falhar com o código dado.
 */
export class InMemoryStaffConsoleApi implements StaffConsoleApiPort {
  me: ConsoleMe = staffConsoleMe();
  roles: StaffRoleView[] = [staffRoleView()];
  readonly steps: OnboardingStep[] = [];
  readonly invites: Array<{ token: string; displayName: string }> = [];
  private readonly failures = new Map<keyof StaffConsoleApiPort, string>();

  failNext(method: keyof StaffConsoleApiPort, code: string): void {
    this.failures.set(method, code);
  }

  async getMe(): Promise<ConsoleMe> {
    this.fail('getMe');
    return structuredClone(this.me);
  }

  async acceptInvite(token: string, displayName: string): Promise<{ signInToken: string }> {
    this.fail('acceptInvite');
    this.invites.push({ token, displayName });
    return { signInToken: 'custom-token' };
  }

  async completeOnboardingStep(step: OnboardingStep): Promise<StaffMemberView> {
    this.fail('completeOnboardingStep');
    this.steps.push(step);
    const done = this.me.onboardingDone;
    if (step.step === 'confidentiality') {
      done.confidentiality = true;
      this.me.member.onboarding.confidentialityAcceptedAt = AT;
    } else if (step.step === 'lgpdTraining') {
      done.lgpdTraining = true;
      this.me.member.onboarding.lgpdTrainingAt = AT;
    } else {
      done.roleTrainings[step.roleId] = true;
      this.me.member.onboarding.roleTrainings[step.roleId] = { at: AT, version: step.version };
    }
    return this.settle();
  }

  async declareAccounts(usernames: string[]): Promise<StaffMemberView> {
    this.fail('declareAccounts');
    this.me.declaredUsernames = [...usernames];
    this.me.member.declaredAccounts = usernames.length;
    this.me.member.onboarding.declarationsAt = AT;
    this.me.onboardingDone.declarations = true;
    return this.settle();
  }

  async revokeOwnSessions(): Promise<void> {
    this.fail('revokeOwnSessions');
  }

  async listRoles(): Promise<StaffRoleView[]> {
    this.fail('listRoles');
    return structuredClone(this.roles);
  }

  /** O console abre com o termo, a LGPD e as contas em dia (os treinamentos liberam cada papel). */
  private settle(): StaffMemberView {
    const done = this.me.onboardingDone;
    this.me.firstAccessComplete = done.confidentiality && done.lgpdTraining && done.declarations;
    if (this.me.firstAccessComplete) this.me.member.status = 'active';
    return structuredClone(this.me.member);
  }

  private fail(method: keyof StaffConsoleApiPort): void {
    const code = this.failures.get(method);
    if (!code) return;
    this.failures.delete(method);
    throw new StaffSessionError(code);
  }
}
