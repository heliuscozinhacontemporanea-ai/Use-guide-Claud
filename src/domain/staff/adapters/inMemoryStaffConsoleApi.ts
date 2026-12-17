import type { StaffConsoleApiPort } from '../ports/staffConsoleApiPort';
import type {
  ConsoleMe,
  GrantDecisionInput,
  GrantProposalInput,
  GrantRevocationReason,
  InviteRevocationReason,
  OffboardingReason,
  OnboardingStep,
  StaffDecision,
  StaffGrantFilter,
  StaffGrantView,
  StaffGroupInput,
  StaffGroupOwnerChoices,
  StaffGroupPatch,
  StaffGroupView,
  StaffHandoverDecision,
  StaffHandoverSubject,
  StaffHandoverView,
  StaffInviteInput,
  StaffInviteView,
  StaffIssuedInvite,
  StaffMemberStatus,
  StaffMemberView,
  StaffPage,
  StaffReviewView,
  StaffRoleView,
} from '../types/staffConsole';
import { StaffSessionError } from '../types/staffSession';
import {
  STAFF_FIXTURE_AT as AT,
  staffConsoleMe,
  staffGrantView,
  staffGroupView,
  staffInviteView,
  staffRoleView,
} from './inMemoryStaffFixtures';

type Method = keyof StaffConsoleApiPort;

/**
 * API do console em memória, só para testes (AGENTS.md §2.2 item 7): muda o estado como o servidor faria,
 * guarda cada escrita em `writes` e `failNext` faz a próxima chamada falhar com o código dado. As
 * permissões não são conferidas aqui: os testes do servidor cuidam disso.
 */
export class InMemoryStaffConsoleApi implements StaffConsoleApiPort {
  me: ConsoleMe = staffConsoleMe();
  roles: StaffRoleView[] = [staffRoleView()];
  members: StaffMemberView[] = [];
  groups: StaffGroupView[] = [];
  grants: StaffGrantView[] = [];
  invites: StaffInviteView[] = [];
  review: StaffReviewView = {
    cycle: null,
    nextOpensAt: '2027-03-01T03:00:00.000Z',
    items: [],
  };
  /** O que `getGroupOwners` devolve; `handoverRequests` guarda cada pedido. */
  handover: StaffHandoverView = { groups: [], candidates: [] };
  readonly handoverRequests: StaffHandoverSubject[] = [];
  readonly steps: OnboardingStep[] = [];
  readonly acceptedInvites: Array<{ token: string; displayName: string }> = [];
  readonly writes: Array<{ method: Method; id?: string; body: unknown }> = [];
  private readonly failures = new Map<Method, string>();
  private sequence = 0;

  failNext(method: Method, code: string): void {
    this.failures.set(method, code);
  }

  async getMe(): Promise<ConsoleMe> {
    this.fail('getMe');
    return structuredClone(this.me);
  }

  async acceptInvite(token: string, displayName: string): Promise<{ signInToken: string }> {
    this.fail('acceptInvite');
    this.acceptedInvites.push({ token, displayName });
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
    this.writes.push({ method: 'revokeOwnSessions', body: null });
  }

  async listRoles(): Promise<StaffRoleView[]> {
    this.fail('listRoles');
    return structuredClone(this.roles);
  }

  async listMembers(query: {
    status: StaffMemberStatus;
    cursor?: string;
    limit?: number;
  }): Promise<StaffPage<StaffMemberView>> {
    this.fail('listMembers');
    const items = this.members.filter((member) => member.status === query.status);
    return { items: structuredClone(items), nextCursor: null };
  }

  async getMember(uid: string): Promise<StaffMemberView> {
    this.fail('getMember');
    return structuredClone(this.find(this.members, (member) => member.uid === uid));
  }

  async offboardMember(
    uid: string,
    decision: StaffHandoverDecision<OffboardingReason>
  ): Promise<StaffMemberView> {
    this.fail('offboardMember');
    const member = this.find(this.members, (item) => item.uid === uid);
    this.writes.push({ method: 'offboardMember', id: uid, body: decision });
    this.handOver(decision.newOwners);
    Object.assign(member, { status: 'offboarded', grants: [], offboardedAt: AT });
    return structuredClone(member);
  }

  async listInvites(status: 'pending' | 'accepted' | 'revoked'): Promise<StaffInviteView[]> {
    this.fail('listInvites');
    // Vencido continua na lista dos abertos: o servidor só calcula o estado pelo prazo.
    const matches = (invite: StaffInviteView) =>
      invite.status === status || (status === 'pending' && invite.status === 'expired');
    return structuredClone(this.invites.filter(matches));
  }

  async createInvite(input: StaffInviteInput): Promise<StaffIssuedInvite> {
    this.fail('createInvite');
    const group = this.find(this.groups, (item) => item.id === input.groupId);
    this.writes.push({ method: 'createInvite', body: input });
    const invite = staffInviteView({
      id: this.nextId('invite'),
      workEmail: input.workEmail,
      groupId: group.id,
      roleId: group.roleId,
      invitedBy: this.me.member.uid,
      endsAt: input.endsOn ? `${input.endsOn}T23:59:59.999-03:00` : null,
    });
    this.invites.push(invite);
    return { invite: structuredClone(invite), token: `token-${invite.id}` };
  }

  async revokeInvite(
    id: string,
    decision: StaffDecision<InviteRevocationReason>
  ): Promise<StaffInviteView> {
    this.fail('revokeInvite');
    const invite = this.find(this.invites, (item) => item.id === id);
    this.writes.push({ method: 'revokeInvite', id, body: decision });
    invite.status = 'revoked';
    return structuredClone(invite);
  }

  async listGroups(): Promise<StaffGroupView[]> {
    this.fail('listGroups');
    return structuredClone(this.groups);
  }

  async getGroup(id: string): Promise<StaffGroupView> {
    this.fail('getGroup');
    return structuredClone(this.find(this.groups, (group) => group.id === id));
  }

  async createGroup(input: StaffGroupInput): Promise<StaffGroupView> {
    this.fail('createGroup');
    this.writes.push({ method: 'createGroup', body: input });
    const group = staffGroupView({ ...input, id: this.nextId('group') });
    this.groups.push(group);
    return structuredClone(group);
  }

  async updateGroup(id: string, patch: StaffGroupPatch): Promise<StaffGroupView> {
    this.fail('updateGroup');
    const group = this.find(this.groups, (item) => item.id === id);
    this.writes.push({ method: 'updateGroup', id, body: patch });
    // Como o servidor, que calcula a falta de dono na leitura: o dono novo pode cuidar (D46).
    const handedOver = patch.ownerUid !== undefined && patch.ownerUid !== group.ownerUid;
    Object.assign(group, patch, handedOver ? { ownerGap: null } : {}, { updatedAt: AT });
    return structuredClone(group);
  }

  async getGroupOwners(subject: StaffHandoverSubject): Promise<StaffHandoverView> {
    this.fail('getGroupOwners');
    this.handoverRequests.push(subject);
    return structuredClone(this.handover);
  }

  async listGrants(filter: StaffGrantFilter): Promise<StaffGrantView[]> {
    this.fail('listGrants');
    const [[key, value] = []] = Object.entries(filter);
    const matches = (grant: StaffGrantView) => grant[key as keyof StaffGrantView] === value;
    return structuredClone(this.grants.filter(matches));
  }

  async proposeGrant(input: GrantProposalInput): Promise<StaffGrantView> {
    this.fail('proposeGrant');
    const group = this.find(this.groups, (item) => item.id === input.groupId);
    this.writes.push({ method: 'proposeGrant', body: input });
    const grant = staffGrantView({
      id: this.nextId('grant'),
      uid: input.uid,
      groupId: group.id,
      roleId: group.roleId,
      reason: input.reason,
      proposedBy: this.me.member.uid,
      endsAt: input.endsOn ? `${input.endsOn}T23:59:59.999-03:00` : null,
      canDecide: false,
    });
    this.grants.push(grant);
    return structuredClone(grant);
  }

  async decideGrant(id: string, decision: GrantDecisionInput): Promise<StaffGrantView> {
    this.fail('decideGrant');
    const grant = this.find(this.grants, (item) => item.id === id);
    this.writes.push({ method: 'decideGrant', id, body: decision });
    Object.assign(grant, {
      status: decision.approve ? 'active' : 'rejected',
      decidedBy: this.me.member.uid,
      decidedAt: AT,
      canDecide: false,
    });
    return structuredClone(grant);
  }

  async revokeGrant(
    id: string,
    decision: StaffHandoverDecision<GrantRevocationReason> & { inReview?: boolean }
  ): Promise<StaffGrantView> {
    this.fail('revokeGrant');
    const grant = this.find(this.grants, (item) => item.id === id);
    this.writes.push({ method: 'revokeGrant', id, body: decision });
    this.handOver(decision.newOwners);
    Object.assign(grant, { status: 'revoked', endedBy: this.me.member.uid, endedAt: AT });
    this.review.items = this.review.items.filter((item) => item.grantId !== id);
    return structuredClone(grant);
  }

  async getReview(): Promise<StaffReviewView> {
    this.fail('getReview');
    return structuredClone(this.review);
  }

  async keepGrant(grantId: string): Promise<StaffGrantView> {
    this.fail('keepGrant');
    const item = this.find(this.review.items, (entry) => entry.grantId === grantId);
    this.writes.push({ method: 'keepGrant', id: grantId, body: null });
    item.kept = true;
    const grant = this.grants.find((entry) => entry.id === grantId);
    if (grant) grant.reviewedAt = AT;
    return structuredClone(
      grant ??
        staffGrantView({
          id: grantId,
          uid: item.uid,
          groupId: item.groupId,
          roleId: item.roleId,
          status: 'active',
          reviewedAt: AT,
        })
    );
  }

  /** O console abre com o termo, a LGPD e as contas em dia (os treinamentos liberam cada papel). */
  private settle(): StaffMemberView {
    const done = this.me.onboardingDone;
    this.me.firstAccessComplete = done.confidentiality && done.lgpdTraining && done.declarations;
    if (this.me.firstAccessComplete) this.me.member.status = 'active';
    return structuredClone(this.me.member);
  }

  private handOver(choices: StaffGroupOwnerChoices): void {
    for (const [groupId, ownerUid] of Object.entries(choices)) {
      const group = this.groups.find((item) => item.id === groupId);
      if (group) Object.assign(group, { ownerUid, ownerGap: null, updatedAt: AT });
    }
  }

  private find<T>(items: T[], match: (item: T) => boolean): T {
    const found = items.find(match);
    if (!found) throw new StaffSessionError('NOT_FOUND');
    return found;
  }

  private nextId(prefix: string): string {
    this.sequence += 1;
    return `${prefix}-new-${this.sequence}`;
  }

  private fail(method: Method): void {
    const code = this.failures.get(method);
    if (!code) return;
    this.failures.delete(method);
    throw new StaffSessionError(code);
  }
}
