import type {
  StaffGrant,
  StaffGrantStatus,
  StaffGroup,
  StaffInvite,
  StaffInviteStatus,
  StaffMember,
  StaffMemberStatus,
} from '../types/staffTypes';

export interface StaffPage<T> {
  items: T[];
  nextCursor: string | null;
}

/**
 * Persistência da equipe (`staffMembers`, `staffGroups`, `staffGrants`, `staffInvites`). As funções
 * `mutate` rodam dentro da transação sobre o estado atual e podem lançar `StaffError`, o que desfaz tudo.
 */
export interface StaffStorePort {
  newId(kind: 'invite' | 'group' | 'grant'): string;

  getMember(uid: string): Promise<StaffMember | null>;
  getMembers(uids: readonly string[]): Promise<StaffMember[]>;
  findMemberByWorkEmail(workEmail: string): Promise<StaffMember | null>;
  listMembers(query: {
    limit: number;
    cursor?: string;
    status?: StaffMemberStatus;
  }): Promise<StaffPage<StaffMember>>;
  /** Pessoas ativas com uma concessão do papel (vencida ou não; quem chama filtra). */
  listActiveMembersWithRole(roleId: string, limit: number): Promise<StaffMember[]>;
  /** Pessoas ativas com concessão em algum dos grupos (revisão do dono do grupo, D45). */
  listMembersInGroups(groupIds: readonly string[], limit: number): Promise<StaffMember[]>;
  listActiveOwners(limit: number): Promise<StaffMember[]>;
  updateMember(uid: string, mutate: (member: StaffMember) => StaffMember): Promise<StaffMember>;
  /** Como `updateMember`, com os Responsáveis ativos lidos na mesma transação. */
  updateOwner(
    uid: string,
    mutate: (member: StaffMember, activeOwnerUids: readonly string[]) => StaffMember
  ): Promise<StaffMember>;
  /** Grava a pessoa nova ou muda a que já existe, na mesma transação (script do Responsável). */
  upsertMember(
    created: StaffMember,
    mutate: (member: StaffMember) => StaffMember
  ): Promise<StaffMember>;
  /**
   * Desliga a pessoa e encerra as concessões abertas dela (ativas e propostas) na mesma transação, com a
   * troca de dono dos grupos dela (D46).
   */
  offboardMember(
    uid: string,
    mutate: (member: StaffMember) => StaffMember,
    endGrant: (grant: StaffGrant) => StaffGrant,
    handover: GroupHandoverWrite
  ): Promise<StaffMember>;

  createInvite(invite: StaffInvite): Promise<void>;
  getInvite(id: string): Promise<StaffInvite | null>;
  getInvites(ids: readonly string[]): Promise<StaffInvite[]>;
  findInviteByTokenHash(tokenHash: string): Promise<StaffInvite | null>;
  findPendingInviteByEmail(workEmail: string): Promise<StaffInvite | null>;
  listInvites(query: { limit: number; status: StaffInviteStatus }): Promise<StaffInvite[]>;
  updateInvite(id: string, mutate: (invite: StaffInvite) => StaffInvite): Promise<StaffInvite>;
  /** Usa o convite, cria a pessoa e a concessão do grupo, se o convite ainda estiver pendente. */
  acceptInvite(
    inviteId: string,
    accept: (invite: StaffInvite) => StaffInvite,
    member: StaffMember,
    grant: StaffGrant
  ): Promise<void>;

  createGroup(group: StaffGroup): Promise<void>;
  getGroup(id: string): Promise<StaffGroup | null>;
  getGroups(ids: readonly string[]): Promise<StaffGroup[]>;
  listGroups(query: { limit: number; ownerUid?: string }): Promise<StaffGroup[]>;
  /** Muda o grupo e, na mesma transação, cada pessoa com concessão nele (o escopo é copiado nela). */
  updateGroup(
    id: string,
    mutate: (group: StaffGroup) => StaffGroup,
    mutateMember: (member: StaffMember, group: StaffGroup) => StaffMember
  ): Promise<StaffGroup>;

  getGrant(id: string): Promise<StaffGrant | null>;
  getGrants(ids: readonly string[]): Promise<StaffGrant[]>;
  listGrants(query: {
    limit: number;
    status?: StaffGrantStatus;
    uid?: string;
    groupId?: string;
  }): Promise<StaffGrant[]>;
  /** Concessões gravadas como ativas, para o job do fim da revisão (D45). */
  listActiveGrants(query: { limit: number; cursor?: string }): Promise<StaffPage<StaffGrant>>;
  /**
   * Cria a concessão e muda a pessoa dela na mesma transação. `replaced` é a concessão de
   * `grant.replacesGrantId` (prorrogação), lida na transação; devolvida, é gravada junto.
   */
  createGrant(
    grant: StaffGrant,
    mutate: (
      member: StaffMember,
      replaced: StaffGrant | null
    ) => GrantWrite<{ member: StaffMember }>
  ): Promise<StaffMember>;
  /**
   * Muda a concessão e a pessoa dela juntas (aprovar, recusar, revogar, manter, terminar). `replaced`
   * é a concessão que esta prorroga, lida e gravada na mesma transação. Com `handover`, a troca de dono
   * dos grupos da pessoa vai junto (tirar o papel, D46).
   */
  updateGrant(
    id: string,
    mutate: (
      grant: StaffGrant,
      member: StaffMember,
      replaced: StaffGrant | null
    ) => GrantWrite<{ grant: StaffGrant; member: StaffMember }>,
    handover?: GroupHandoverWrite
  ): Promise<{ grant: StaffGrant; member: StaffMember }>;
}

/**
 * Troca de dono dos grupos de quem deixa de poder cuidar deles (D46). Na transação, o armazenamento lê os
 * grupos de `fromUid` e as pessoas de `candidateUids` antes de gravar qualquer coisa; `apply` roda depois
 * do `mutate` e devolve os grupos com o dono novo, gravados junto. Se lançar, nada é gravado.
 */
export interface GroupHandoverWrite {
  fromUid: string;
  candidateUids: readonly string[];
  apply(owned: StaffGroup[], candidates: StaffMember[]): StaffGroup[];
}

/** O que a mudança grava, com a concessão prorrogada quando ela também muda. */
export type GrantWrite<T> = T & { replaced?: StaffGrant | null };
