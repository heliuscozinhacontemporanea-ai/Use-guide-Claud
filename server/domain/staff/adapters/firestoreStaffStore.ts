import { FieldPath, type Query, Timestamp, type Transaction } from 'firebase-admin/firestore';
import { adminDb } from '../../../infrastructure/firebase/adminClient';
import {
  grantFromDoc,
  grantToDoc,
  groupFromDoc,
  groupToDoc,
  inviteFromDoc,
  inviteToDoc,
  memberFromDoc,
  memberToDoc,
} from '../dtos/staffPersistence';
import { StaffError } from '../errors/staffError';
import type {
  GrantWrite,
  GroupHandoverWrite,
  StaffPage,
  StaffStorePort,
} from '../ports/staffStorePort';
import type {
  StaffGrant,
  StaffGrantStatus,
  StaffGroup,
  StaffInvite,
  StaffInviteStatus,
  StaffMember,
  StaffMemberStatus,
} from '../types/staffTypes';
import { prepareGroupHandover } from './firestoreGroupHandover';
import { decodeCursor, encodeCursor } from './firestoreStaffCursor';

const MEMBERS = 'staffMembers';
const GROUPS = 'staffGroups';
const GRANTS = 'staffGrants';
const INVITES = 'staffInvites';
const GET_ALL_CHUNK = 100;
/** `array-contains-any` aceita até 30 valores por consulta. */
const ARRAY_ANY_CHUNK = 30;

const col = (name: string) => adminDb.collection(name);

/** Leitura em lote (`getAll`, até 100 por chamada); quem não existe fica de fora. */
async function getAllDocs<T>(
  name: string,
  ids: readonly string[],
  read: (id: string, data: Record<string, unknown>) => T
): Promise<T[]> {
  const found: T[] = [];
  for (let i = 0; i < ids.length; i += GET_ALL_CHUNK) {
    const refs = ids.slice(i, i + GET_ALL_CHUNK).map((id) => col(name).doc(id));
    for (const snap of await adminDb.getAll(...refs)) {
      if (snap.exists) found.push(read(snap.id, snap.data() ?? {}));
    }
  }
  return found;
}

// `purgeAt` vai como Timestamp: a política de TTL do Firestore só apaga por campo de data
// (firestore.indexes.json).
function inviteDoc(invite: StaffInvite): Record<string, unknown> {
  return { ...inviteToDoc(invite), purgeAt: Timestamp.fromDate(new Date(invite.purgeAt)) };
}

function readInvite(id: string, data: Record<string, unknown>): StaffInvite {
  const { purgeAt } = data;
  return inviteFromDoc(id, {
    ...data,
    purgeAt: purgeAt instanceof Timestamp ? purgeAt.toDate().toISOString() : purgeAt,
  });
}

async function memberInTx(tx: Transaction, uid: string): Promise<StaffMember> {
  const snap = await tx.get(col(MEMBERS).doc(uid));
  if (!snap.exists) throw new StaffError('NOT_FOUND', 'Pessoa não encontrada.');
  return memberFromDoc(uid, snap.data() ?? {});
}

async function replacedInTx(tx: Transaction, id: string | null): Promise<StaffGrant | null> {
  if (!id) return null;
  const snap = await tx.get(col(GRANTS).doc(id));
  return snap.exists ? grantFromDoc(id, snap.data() ?? {}) : null;
}

/** Persistência da equipe no Firestore (Admin SDK); as coleções são só do servidor (rules `if false`). */
export class FirestoreStaffStore implements StaffStorePort {
  newId(kind: 'invite' | 'group' | 'grant'): string {
    const name = kind === 'invite' ? INVITES : kind === 'group' ? GROUPS : GRANTS;
    return col(name).doc().id;
  }

  async getMember(uid: string): Promise<StaffMember | null> {
    const snap = await col(MEMBERS).doc(uid).get();
    return snap.exists ? memberFromDoc(uid, snap.data() ?? {}) : null;
  }

  getMembers(uids: readonly string[]): Promise<StaffMember[]> {
    return getAllDocs(MEMBERS, uids, memberFromDoc);
  }

  async findMemberByWorkEmail(workEmail: string): Promise<StaffMember | null> {
    const snap = await col(MEMBERS).where('workEmail', '==', workEmail).limit(1).get();
    const doc = snap.docs[0];
    return doc ? memberFromDoc(doc.id, doc.data()) : null;
  }

  async listMembers(query: {
    limit: number;
    cursor?: string;
    status?: StaffMemberStatus;
  }): Promise<StaffPage<StaffMember>> {
    let q: Query = col(MEMBERS);
    if (query.status) q = q.where('status', '==', query.status);
    q = q.orderBy('createdAt', 'desc').orderBy(FieldPath.documentId(), 'desc');
    if (query.cursor) q = q.startAfter(...decodeCursor(query.cursor));
    const snap = await q.limit(query.limit + 1).get();
    const items = snap.docs.slice(0, query.limit).map((doc) => memberFromDoc(doc.id, doc.data()));
    const last = items[items.length - 1];
    return {
      items,
      nextCursor:
        snap.docs.length > query.limit && last ? encodeCursor([last.createdAt, last.uid]) : null,
    };
  }

  async listActiveMembersWithRole(roleId: string, limit: number): Promise<StaffMember[]> {
    const snap = await col(MEMBERS)
      .where('status', '==', 'active')
      .where('roleIds', 'array-contains', roleId)
      .limit(limit)
      .get();
    return snap.docs.map((doc) => memberFromDoc(doc.id, doc.data()));
  }

  async listMembersInGroups(groupIds: readonly string[], limit: number): Promise<StaffMember[]> {
    const found = new Map<string, StaffMember>();
    for (let i = 0; i < groupIds.length && found.size < limit; i += ARRAY_ANY_CHUNK) {
      const snap = await col(MEMBERS)
        .where('groupIds', 'array-contains-any', groupIds.slice(i, i + ARRAY_ANY_CHUNK))
        .limit(limit)
        .get();
      for (const doc of snap.docs) found.set(doc.id, memberFromDoc(doc.id, doc.data()));
    }
    return [...found.values()].filter((member) => member.status === 'active').slice(0, limit);
  }

  async upsertMember(
    created: StaffMember,
    mutate: (member: StaffMember) => StaffMember
  ): Promise<StaffMember> {
    const ref = col(MEMBERS).doc(created.uid);
    return adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const next = snap.exists ? mutate(memberFromDoc(created.uid, snap.data() ?? {})) : created;
      tx.set(ref, memberToDoc(next));
      return next;
    });
  }

  private activeOwners() {
    return col(MEMBERS).where('isOwner', '==', true).where('status', '==', 'active');
  }

  async listActiveOwners(limit: number): Promise<StaffMember[]> {
    const snap = await this.activeOwners().limit(limit).get();
    return snap.docs.map((doc) => memberFromDoc(doc.id, doc.data()));
  }

  updateOwner(
    uid: string,
    mutate: (member: StaffMember, activeOwnerUids: readonly string[]) => StaffMember
  ): Promise<StaffMember> {
    return adminDb.runTransaction(async (tx) => {
      const owners = await tx.get(this.activeOwners());
      const next = mutate(
        await memberInTx(tx, uid),
        owners.docs.map((doc) => doc.id)
      );
      tx.set(col(MEMBERS).doc(uid), memberToDoc(next));
      return next;
    });
  }

  updateMember(uid: string, mutate: (member: StaffMember) => StaffMember): Promise<StaffMember> {
    return adminDb.runTransaction(async (tx) => {
      const next = mutate(await memberInTx(tx, uid));
      tx.set(col(MEMBERS).doc(uid), memberToDoc(next));
      return next;
    });
  }

  offboardMember(
    uid: string,
    mutate: (member: StaffMember) => StaffMember,
    endGrant: (grant: StaffGrant) => StaffGrant,
    handover: GroupHandoverWrite
  ): Promise<StaffMember> {
    return adminDb.runTransaction(async (tx) => {
      const member = await memberInTx(tx, uid);
      const open = await tx.get(
        col(GRANTS).where('uid', '==', uid).where('status', 'in', ['active', 'pending'])
      );
      const handOver = await prepareGroupHandover(tx, handover);
      const next = mutate(member);
      handOver();
      for (const doc of open.docs) {
        tx.set(doc.ref, grantToDoc(endGrant(grantFromDoc(doc.id, doc.data()))));
      }
      tx.set(col(MEMBERS).doc(uid), memberToDoc(next));
      return next;
    });
  }

  async createInvite(invite: StaffInvite): Promise<void> {
    await col(INVITES).doc(invite.id).create(inviteDoc(invite));
  }

  async getInvite(id: string): Promise<StaffInvite | null> {
    const snap = await col(INVITES).doc(id).get();
    return snap.exists ? readInvite(id, snap.data() ?? {}) : null;
  }

  getInvites(ids: readonly string[]): Promise<StaffInvite[]> {
    return getAllDocs(INVITES, ids, readInvite);
  }

  async findInviteByTokenHash(tokenHash: string): Promise<StaffInvite | null> {
    const snap = await col(INVITES).where('tokenHash', '==', tokenHash).limit(1).get();
    const doc = snap.docs[0];
    return doc ? readInvite(doc.id, doc.data()) : null;
  }

  async findPendingInviteByEmail(workEmail: string): Promise<StaffInvite | null> {
    const snap = await col(INVITES)
      .where('workEmail', '==', workEmail)
      .where('status', '==', 'pending')
      .limit(10)
      .get();
    const invites = snap.docs.map((doc) => readInvite(doc.id, doc.data()));
    invites.sort((a, b) => b.expiresAt.localeCompare(a.expiresAt));
    return invites[0] ?? null;
  }

  async listInvites(query: { limit: number; status: StaffInviteStatus }): Promise<StaffInvite[]> {
    const snap = await col(INVITES)
      .where('status', '==', query.status)
      .orderBy('createdAt', 'desc')
      .limit(query.limit)
      .get();
    return snap.docs.map((doc) => readInvite(doc.id, doc.data()));
  }

  updateInvite(id: string, mutate: (invite: StaffInvite) => StaffInvite): Promise<StaffInvite> {
    return adminDb.runTransaction(async (tx) => {
      const ref = col(INVITES).doc(id);
      const snap = await tx.get(ref);
      if (!snap.exists) throw new StaffError('NOT_FOUND', 'Convite não encontrado.');
      const next = mutate(readInvite(id, snap.data() ?? {}));
      tx.set(ref, inviteDoc(next));
      return next;
    });
  }

  async acceptInvite(
    inviteId: string,
    accept: (invite: StaffInvite) => StaffInvite,
    member: StaffMember,
    grant: StaffGrant
  ): Promise<void> {
    await adminDb.runTransaction(async (tx) => {
      const ref = col(INVITES).doc(inviteId);
      const snap = await tx.get(ref);
      if (!snap.exists) throw new StaffError('INVITE_INVALID', 'Convite inválido ou vencido.');
      tx.set(ref, inviteDoc(accept(readInvite(inviteId, snap.data() ?? {}))));
      tx.create(col(MEMBERS).doc(member.uid), memberToDoc(member));
      tx.create(col(GRANTS).doc(grant.id), grantToDoc(grant));
    });
  }

  async createGroup(group: StaffGroup): Promise<void> {
    await col(GROUPS).doc(group.id).create(groupToDoc(group));
  }

  async getGroup(id: string): Promise<StaffGroup | null> {
    const snap = await col(GROUPS).doc(id).get();
    return snap.exists ? groupFromDoc(id, snap.data() ?? {}) : null;
  }

  getGroups(ids: readonly string[]): Promise<StaffGroup[]> {
    return getAllDocs(GROUPS, ids, groupFromDoc);
  }

  async listGroups(query: { limit: number; ownerUid?: string }): Promise<StaffGroup[]> {
    let q: Query = col(GROUPS);
    if (query.ownerUid) q = q.where('ownerUid', '==', query.ownerUid);
    const snap = await q.orderBy('name').limit(query.limit).get();
    return snap.docs.map((doc) => groupFromDoc(doc.id, doc.data()));
  }

  updateGroup(
    id: string,
    mutate: (group: StaffGroup) => StaffGroup,
    mutateMember: (member: StaffMember, group: StaffGroup) => StaffMember
  ): Promise<StaffGroup> {
    return adminDb.runTransaction(async (tx) => {
      const ref = col(GROUPS).doc(id);
      const snap = await tx.get(ref);
      if (!snap.exists) throw new StaffError('NOT_FOUND', 'Grupo não encontrado.');
      const members = await tx.get(col(MEMBERS).where('groupIds', 'array-contains', id));
      const next = mutate(groupFromDoc(id, snap.data() ?? {}));
      tx.set(ref, groupToDoc(next));
      for (const doc of members.docs) {
        tx.set(doc.ref, memberToDoc(mutateMember(memberFromDoc(doc.id, doc.data()), next)));
      }
      return next;
    });
  }

  async getGrant(id: string): Promise<StaffGrant | null> {
    const snap = await col(GRANTS).doc(id).get();
    return snap.exists ? grantFromDoc(id, snap.data() ?? {}) : null;
  }

  getGrants(ids: readonly string[]): Promise<StaffGrant[]> {
    return getAllDocs(GRANTS, ids, grantFromDoc);
  }

  async listGrants(query: {
    limit: number;
    status?: StaffGrantStatus;
    uid?: string;
    groupId?: string;
  }): Promise<StaffGrant[]> {
    let q: Query = col(GRANTS);
    if (query.uid) q = q.where('uid', '==', query.uid);
    if (query.groupId) q = q.where('groupId', '==', query.groupId);
    if (query.status) q = q.where('status', '==', query.status);
    const snap = await q.orderBy('proposedAt', 'desc').limit(query.limit).get();
    return snap.docs.map((doc) => grantFromDoc(doc.id, doc.data()));
  }

  async listActiveGrants(query: {
    limit: number;
    cursor?: string;
  }): Promise<StaffPage<StaffGrant>> {
    let q: Query = col(GRANTS)
      .where('status', '==', 'active')
      .orderBy('proposedAt', 'desc')
      .orderBy(FieldPath.documentId(), 'desc');
    if (query.cursor) q = q.startAfter(...decodeCursor(query.cursor));
    const snap = await q.limit(query.limit + 1).get();
    const items = snap.docs.slice(0, query.limit).map((doc) => grantFromDoc(doc.id, doc.data()));
    const last = items[items.length - 1];
    return {
      items,
      nextCursor:
        snap.docs.length > query.limit && last ? encodeCursor([last.proposedAt, last.id]) : null,
    };
  }

  createGrant(
    grant: StaffGrant,
    mutate: (
      member: StaffMember,
      replaced: StaffGrant | null
    ) => GrantWrite<{ member: StaffMember }>
  ): Promise<StaffMember> {
    return adminDb.runTransaction(async (tx) => {
      const replaced = await replacedInTx(tx, grant.replacesGrantId);
      const result = mutate(await memberInTx(tx, grant.uid), replaced);
      tx.create(col(GRANTS).doc(grant.id), grantToDoc(grant));
      tx.set(col(MEMBERS).doc(grant.uid), memberToDoc(result.member));
      if (result.replaced) tx.set(col(GRANTS).doc(result.replaced.id), grantToDoc(result.replaced));
      return result.member;
    });
  }

  updateGrant(
    id: string,
    mutate: (
      grant: StaffGrant,
      member: StaffMember,
      replaced: StaffGrant | null
    ) => GrantWrite<{ grant: StaffGrant; member: StaffMember }>,
    handover?: GroupHandoverWrite
  ): Promise<{ grant: StaffGrant; member: StaffMember }> {
    return adminDb.runTransaction(async (tx) => {
      const ref = col(GRANTS).doc(id);
      const snap = await tx.get(ref);
      if (!snap.exists) throw new StaffError('NOT_FOUND', 'Concessão não encontrada.');
      const current = grantFromDoc(id, snap.data() ?? {});
      const replaced = await replacedInTx(tx, current.replacesGrantId);
      const member = await memberInTx(tx, current.uid);
      const handOver = await prepareGroupHandover(tx, handover);
      const result = mutate(current, member, replaced);
      handOver();
      tx.set(ref, grantToDoc(result.grant));
      tx.set(col(MEMBERS).doc(current.uid), memberToDoc(result.member));
      if (result.replaced) tx.set(col(GRANTS).doc(result.replaced.id), grantToDoc(result.replaced));
      return { grant: result.grant, member: result.member };
    });
  }
}
