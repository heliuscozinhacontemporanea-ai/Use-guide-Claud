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
  StaffGroupPatch,
  StaffGroupView,
  StaffInviteInput,
  StaffInviteView,
  StaffIssuedInvite,
  StaffMemberStatus,
  StaffMemberView,
  StaffPage,
  StaffReviewView,
  StaffRoleView,
} from '../types/staffConsole';

/** API do console (`/api/console`): a própria pessoa e a Equipe. A Auditoria é do domínio `audit`. */
export interface StaffConsoleApiPort {
  getMe(): Promise<ConsoleMe>;
  acceptInvite(token: string, displayName: string): Promise<{ signInToken: string }>;
  completeOnboardingStep(step: OnboardingStep): Promise<StaffMemberView>;
  declareAccounts(usernames: string[]): Promise<StaffMemberView>;
  revokeOwnSessions(): Promise<void>;
  listRoles(): Promise<StaffRoleView[]>;

  /** Até 50 por página (`limit`, padrão do servidor: 20). */
  listMembers(query: {
    status: StaffMemberStatus;
    cursor?: string;
    limit?: number;
  }): Promise<StaffPage<StaffMemberView>>;
  getMember(uid: string): Promise<StaffMemberView>;
  offboardMember(uid: string, decision: StaffDecision<OffboardingReason>): Promise<StaffMemberView>;

  listInvites(status: 'pending' | 'accepted' | 'revoked'): Promise<StaffInviteView[]>;
  createInvite(input: StaffInviteInput): Promise<StaffIssuedInvite>;
  revokeInvite(
    id: string,
    decision: StaffDecision<InviteRevocationReason>
  ): Promise<StaffInviteView>;

  listGroups(): Promise<StaffGroupView[]>;
  getGroup(id: string): Promise<StaffGroupView>;
  createGroup(input: StaffGroupInput): Promise<StaffGroupView>;
  updateGroup(id: string, patch: StaffGroupPatch): Promise<StaffGroupView>;

  listGrants(filter: StaffGrantFilter): Promise<StaffGrantView[]>;
  proposeGrant(input: GrantProposalInput): Promise<StaffGrantView>;
  decideGrant(id: string, decision: GrantDecisionInput): Promise<StaffGrantView>;
  revokeGrant(id: string, decision: StaffDecision<GrantRevocationReason>): Promise<StaffGrantView>;

  /** Revisão de acessos (D45): a aberta, a próxima e as pessoas dos grupos que a pessoa revisa. */
  getReview(): Promise<StaffReviewView>;
  /** "Manter" numa revisão aberta; tirar é `revokeGrant`. */
  keepGrant(grantId: string): Promise<StaffGrantView>;
}
