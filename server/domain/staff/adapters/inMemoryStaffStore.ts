import { StaffError } from '../errors/staffError';
import type {
  GrantWrite,
  GroupHandoverWrite,
  StaffPage,
  StaffStorePort,
} from '../ports/staffStorePort';
import type { StaffRoleId } from '../types/staffRoles';
import {
  STAFF_ONBOARDING_VERSIONS,
  type StaffGrant,
  type StaffGroup,
  type StaffInvite,
  type StaffMember,
} from '../types/staffTypes';

/** Armazenamento em memória, só para os testes do domínio (§2.2 item 7). */
export class InMemoryStaffStore implements StaffStorePort {
  members = new Map<string, StaffMember>();
  groups = new Map<string, StaffGroup>();
  grants = new Map<string, StaffGrant>();
  invites = new Map<string, StaffInvite>();
  private seq = 0;

  newId(kind: 'invite' | 'group' | 'grant'): string {
    this.seq += 1;
    return `${kind}-${this.seq}`;
  }

  async getMember(uid: string) {
    return this.members.get(uid) ?? null;
  }
  async getMembers(uids: readonly string[]) {
    return uids.flatMap((uid) => this.members.get(uid) ?? []);
  }
  async findMemberByWorkEmail(workEmail: string) {
    return [...this.members.values()].find((member) => member.workEmail === workEmail) ?? null;
  }
  async listMembers(query: {
    limit: number;
    status?: StaffMember['status'];
  }): Promise<StaffPage<StaffMember>> {
    const items = [...this.members.values()]
      .filter((member) => !query.status || member.status === query.status)
      .slice(0, query.limit);
    return { items, nextCursor: null };
  }
  async listActiveMembersWithRole(roleId: string, limit: number) {
    return [...this.members.values()]
      .filter((m) => m.status === 'active' && m.grants.some((g) => g.roleId === roleId))
      .slice(0, limit);
  }
  async listMembersInGroups(groupIds: readonly string[], limit: number) {
    return [...this.members.values()]
      .filter((m) => m.status === 'active' && m.grants.some((g) => groupIds.includes(g.groupId)))
      .slice(0, limit);
  }
  async listActiveOwners(limit: number) {
    return [...this.members.values()]
      .filter((member) => member.isOwner && member.status === 'active')
      .slice(0, limit);
  }
  async upsertMember(created: StaffMember, mutate: (member: StaffMember) => StaffMember) {
    const current = this.members.get(created.uid);
    const next = current ? mutate(current) : created;
    this.members.set(next.uid, next);
    return next;
  }

  async updateOwner(
    uid: string,
    mutate: (member: StaffMember, activeOwnerUids: readonly string[]) => StaffMember
  ) {
    const owners = (await this.listActiveOwners(Number.POSITIVE_INFINITY)).map(({ uid }) => uid);
    return this.updateMember(uid, (member) => mutate(member, owners));
  }

  async updateMember(uid: string, mutate: (member: StaffMember) => StaffMember) {
    const current = this.members.get(uid);
    if (!current) throw new StaffError('NOT_FOUND', 'Pessoa não encontrada.');
    const next = mutate(current);
    this.members.set(uid, next);
    return next;
  }
  /** Como a transação do Firestore: calcula tudo antes de gravar; um erro não deixa nada pela metade. */
  async offboardMember(
    uid: string,
    mutate: (member: StaffMember) => StaffMember,
    endGrant: (grant: StaffGrant) => StaffGrant,
    handover: GroupHandoverWrite
  ) {
    const current = this.members.get(uid);
    if (!current) throw new StaffError('NOT_FOUND', 'Pessoa não encontrada.');
    const next = mutate(current);
    const ended = [...this.grants.values()]
      .filter((grant) => grant.uid === uid && ['active', 'pending'].includes(grant.status))
      .map(endGrant);
    const groups = this.handedOver(handover);
    this.members.set(uid, next);
    for (const grant of ended) this.grants.set(grant.id, grant);
    for (const group of groups) this.groups.set(group.id, group);
    return next;
  }

  async createInvite(invite: StaffInvite) {
    this.invites.set(invite.id, invite);
  }
  async getInvite(id: string) {
    return this.invites.get(id) ?? null;
  }
  async getInvites(ids: readonly string[]) {
    return ids.flatMap((id) => this.invites.get(id) ?? []);
  }
  async findInviteByTokenHash(tokenHash: string) {
    return [...this.invites.values()].find((invite) => invite.tokenHash === tokenHash) ?? null;
  }
  async findPendingInviteByEmail(workEmail: string) {
    return (
      [...this.invites.values()].find(
        (invite) => invite.workEmail === workEmail && invite.status === 'pending'
      ) ?? null
    );
  }
  async listInvites(query: { limit: number; status: StaffInvite['status'] }) {
    return [...this.invites.values()]
      .filter((i) => i.status === query.status)
      .slice(0, query.limit);
  }
  async updateInvite(id: string, mutate: (invite: StaffInvite) => StaffInvite) {
    const current = this.invites.get(id);
    if (!current) throw new StaffError('NOT_FOUND', 'Convite não encontrado.');
    const next = mutate(current);
    this.invites.set(id, next);
    return next;
  }
  async acceptInvite(
    inviteId: string,
    accept: (invite: StaffInvite) => StaffInvite,
    member: StaffMember,
    grant: StaffGrant
  ) {
    const current = this.invites.get(inviteId);
    if (!current) throw new StaffError('INVITE_INVALID', 'Convite inválido ou vencido.');
    const next = accept(current);
    if (this.members.has(member.uid)) throw new Error('já existe');
    this.invites.set(inviteId, next);
    this.members.set(member.uid, member);
    this.grants.set(grant.id, grant);
  }

  async createGroup(group: StaffGroup) {
    this.groups.set(group.id, group);
  }
  async getGroup(id: string) {
    return this.groups.get(id) ?? null;
  }
  async getGroups(ids: readonly string[]) {
    return ids.flatMap((id) => this.groups.get(id) ?? []);
  }
  async listGroups(query: { limit: number; ownerUid?: string }) {
    return [...this.groups.values()]
      .filter((group) => !query.ownerUid || group.ownerUid === query.ownerUid)
      .slice(0, query.limit);
  }
  async updateGroup(
    id: string,
    mutate: (group: StaffGroup) => StaffGroup,
    mutateMember: (member: StaffMember, group: StaffGroup) => StaffMember
  ) {
    const current = this.groups.get(id);
    if (!current) throw new StaffError('NOT_FOUND', 'Grupo não encontrado.');
    const next = mutate(current);
    this.groups.set(id, next);
    for (const member of this.members.values()) {
      if (member.grants.some((grant) => grant.groupId === id)) {
        this.members.set(member.uid, mutateMember(member, next));
      }
    }
    return next;
  }

  async getGrant(id: string) {
    return this.grants.get(id) ?? null;
  }
  async getGrants(ids: readonly string[]) {
    return ids.flatMap((id) => this.grants.get(id) ?? []);
  }
  async listGrants(query: {
    limit: number;
    status?: StaffGrant['status'];
    uid?: string;
    groupId?: string;
  }) {
    return [...this.grants.values()]
      .filter(
        (grant) =>
          (!query.status || grant.status === query.status) &&
          (!query.uid || grant.uid === query.uid) &&
          (!query.groupId || grant.groupId === query.groupId)
      )
      .slice(0, query.limit);
  }
  /** Mesma ordem e cursor por valor do Firestore: a página não pula nada quando uma concessão sai. */
  async listActiveGrants(query: { limit: number; cursor?: string }) {
    const key = (grant: StaffGrant) => `${grant.proposedAt}|${grant.id}`;
    const active = [...this.grants.values()]
      .filter((grant) => grant.status === 'active')
      .filter((grant) => !query.cursor || key(grant) < query.cursor)
      .sort((a, b) => key(b).localeCompare(key(a)));
    const items = active.slice(0, query.limit);
    const last = items[items.length - 1];
    return { items, nextCursor: active.length > query.limit && last ? key(last) : null };
  }
  async createGrant(
    grant: StaffGrant,
    mutate: (
      member: StaffMember,
      replaced: StaffGrant | null
    ) => GrantWrite<{ member: StaffMember }>
  ) {
    const member = this.members.get(grant.uid);
    if (!member) throw new StaffError('NOT_FOUND', 'Pessoa não encontrada.');
    const result = mutate(member, this.replacedOf(grant));
    this.grants.set(grant.id, grant);
    this.members.set(member.uid, result.member);
    if (result.replaced) this.grants.set(result.replaced.id, result.replaced);
    return result.member;
  }
  async updateGrant(
    id: string,
    mutate: (
      grant: StaffGrant,
      member: StaffMember,
      replaced: StaffGrant | null
    ) => GrantWrite<{ grant: StaffGrant; member: StaffMember }>,
    handover?: GroupHandoverWrite
  ) {
    const grant = this.grants.get(id);
    const member = grant ? this.members.get(grant.uid) : undefined;
    if (!grant || !member) throw new StaffError('NOT_FOUND', 'Concessão não encontrada.');
    const result = mutate(grant, member, this.replacedOf(grant));
    const groups = handover ? this.handedOver(handover) : [];
    this.grants.set(id, result.grant);
    this.members.set(member.uid, result.member);
    if (result.replaced) this.grants.set(result.replaced.id, result.replaced);
    for (const group of groups) this.groups.set(group.id, group);
    return { grant: result.grant, member: result.member };
  }
  private replacedOf(grant: StaffGrant): StaffGrant | null {
    return grant.replacesGrantId ? (this.grants.get(grant.replacesGrantId) ?? null) : null;
  }
  private handedOver(handover: GroupHandoverWrite): StaffGroup[] {
    const owned = [...this.groups.values()].filter((group) => group.ownerUid === handover.fromUid);
    const candidates = handover.candidateUids.flatMap((uid) => this.members.get(uid) ?? []);
    return handover.apply(owned, candidates);
  }
}

/** Pessoa ativa com o primeiro acesso feito em `at` e, opcionalmente, papéis já treinados. */
export function readyStaffMember(
  uid: string,
  at: string,
  options: {
    isOwner?: boolean;
    /** Sem `endsAt`, o papel não tem data de fim; vale desde `at`. */
    roles?: Array<{ roleId: StaffRoleId; groupId: string; endsAt?: string | null }>;
  } = {}
): StaffMember {
  const done = (version: number) => ({ at, version });
  const roles = options.roles ?? [];
  return {
    uid,
    orgId: 'useguide',
    isOwner: options.isOwner ?? false,
    displayName: `${uid} X.`,
    workEmail: `${uid}@useguide.com.br`,
    status: 'active',
    onboarding: {
      confidentiality: done(STAFF_ONBOARDING_VERSIONS.confidentiality),
      lgpdTraining: done(STAFF_ONBOARDING_VERSIONS.lgpdTraining),
      roleTrainings: Object.fromEntries(
        roles.map((role) => [role.roleId, done(STAFF_ONBOARDING_VERSIONS.roleTraining)])
      ),
      declarationsAt: at,
    },
    declaredAccountUids: [],
    grants: roles.map((role) => ({
      grantId: `seed-${uid}-${role.groupId}`,
      roleId: role.roleId,
      groupId: role.groupId,
      scope: { queues: [], locales: [], destinations: [] },
      since: at,
      endsAt: role.endsAt ?? null,
      reviewedAt: null,
    })),
    invitedBy: null,
    createdAt: at,
    activatedAt: at,
    offboardedAt: null,
  };
}

const NO_SCOPE = { queues: [], locales: [], destinations: [] };

/**
 * Equipe de teste: o Responsável, um Administrador de acesso, um Líder de atendimento dono dos grupos
 * de atendimento e uma pessoa sem papel. Grupos de vários papéis para as regras de concessão.
 */
export function seedStaffScenario(store: InMemoryStaffStore, at: string): void {
  const group = (id: string, roleId: StaffRoleId, ownerUid: string) =>
    store.groups.set(id, {
      id,
      name: id,
      roleId,
      scope: NO_SCOPE,
      ownerUid,
      orgId: 'useguide',
      createdBy: 'owner',
      createdAt: at,
      updatedAt: at,
    });
  group('g-access', 'accessAdmin', 'owner');
  group('g-lead', 'supportLead', 'admin1');
  group('g-s1', 'support1', 'lead1');
  group('g-s2', 'support2', 'lead1');
  group('g-fin', 'financeAnalyst', 'lead1');
  group('g-fap', 'financeApprover', 'admin1');
  group('g-aud', 'auditor', 'owner');

  const member = (m: StaffMember) => store.members.set(m.uid, m);
  member(readyStaffMember('owner', at, { isOwner: true }));
  member(
    readyStaffMember('admin1', at, {
      roles: [{ roleId: 'accessAdmin', groupId: 'g-access' }],
    })
  );
  member(
    readyStaffMember('lead1', at, {
      roles: [{ roleId: 'supportLead', groupId: 'g-lead' }],
    })
  );
  member(readyStaffMember('agent', at));
}
