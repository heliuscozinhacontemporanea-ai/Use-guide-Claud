import { FieldPath, type Query, Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '../../../infrastructure/firebase/adminClient';
import { AuditError } from '../errors/auditError';
import type { AuditStorePort } from '../ports/auditStorePort';
import type { AuditEntry, AuditPage, AuditQuery } from '../types/auditEntry';

const COLLECTION = 'auditEntries';

interface StoredAuditEntry {
  at: string;
  expireAt: Timestamp;
  actorUid: string;
  actorIsOwner: boolean;
  actorRoleIds: string[];
  actorOrgId: string;
  action: string;
  area: AuditEntry['area'];
  targetType: string;
  targetId: string;
  reason?: string;
  note?: string;
  flags?: AuditEntry['flags'];
  requestId?: string;
  originIp?: string;
  originSession?: string;
  originDevice?: string;
  retention: AuditEntry['retention'];
}

function encodeCursor(at: string, id: string): string {
  return Buffer.from(JSON.stringify([at, id])).toString('base64url');
}

function decodeCursor(cursor: string): [string, string] {
  try {
    const value: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (
      Array.isArray(value) &&
      value.length === 2 &&
      typeof value[0] === 'string' &&
      typeof value[1] === 'string'
    ) {
      return [value[0], value[1]];
    }
  } catch {
    // cai no erro abaixo
  }
  throw new AuditError('AUDIT_INVALID_CURSOR', 'Cursor inválido.');
}

function toEntry(id: string, data: StoredAuditEntry): AuditEntry {
  return {
    id,
    at: data.at,
    expireAt: data.expireAt.toDate().toISOString(),
    actor: {
      uid: data.actorUid,
      isOwner: data.actorIsOwner,
      roleIds: data.actorRoleIds,
      orgId: data.actorOrgId,
    },
    action: data.action,
    area: data.area,
    target: { type: data.targetType, id: data.targetId },
    ...(data.reason ? { reason: data.reason } : {}),
    ...(data.note ? { note: data.note } : {}),
    ...(data.flags?.length ? { flags: data.flags } : {}),
    ...(data.requestId ? { requestId: data.requestId } : {}),
    ...(data.originIp || data.originSession || data.originDevice
      ? {
          origin: {
            ip: data.originIp ?? null,
            session: data.originSession ?? null,
            device: data.originDevice ?? null,
          },
        }
      : {}),
    retention: data.retention,
  };
}

/**
 * `auditEntries`: só o servidor lê e grava (`allow read, write: if false`). Campos achatados para os
 * índices; `expireAt` é Timestamp para a política de TTL do Firestore apagar a entrada vencida.
 */
export class FirestoreAuditStore implements AuditStorePort {
  newId(): string {
    return adminDb.collection(COLLECTION).doc().id;
  }

  async append(entry: AuditEntry): Promise<void> {
    const stored: StoredAuditEntry = {
      at: entry.at,
      expireAt: Timestamp.fromDate(new Date(entry.expireAt)),
      actorUid: entry.actor.uid,
      actorIsOwner: entry.actor.isOwner,
      actorRoleIds: entry.actor.roleIds,
      actorOrgId: entry.actor.orgId,
      action: entry.action,
      area: entry.area,
      targetType: entry.target.type,
      targetId: entry.target.id,
      ...(entry.reason ? { reason: entry.reason } : {}),
      ...(entry.note ? { note: entry.note } : {}),
      ...(entry.flags?.length ? { flags: entry.flags } : {}),
      ...(entry.requestId ? { requestId: entry.requestId } : {}),
      ...(entry.origin?.ip ? { originIp: entry.origin.ip } : {}),
      ...(entry.origin?.session ? { originSession: entry.origin.session } : {}),
      ...(entry.origin?.device ? { originDevice: entry.origin.device } : {}),
      retention: entry.retention,
    };
    // `create` e não `set`: uma entrada nunca é sobrescrita.
    await adminDb.collection(COLLECTION).doc(entry.id).create(stored);
  }

  async list(query: AuditQuery): Promise<AuditPage> {
    let ref: Query = adminDb.collection(COLLECTION);
    if (query.actorUid) ref = ref.where('actorUid', '==', query.actorUid);
    if (query.target) {
      ref = ref
        .where('targetType', '==', query.target.type)
        .where('targetId', '==', query.target.id);
    }
    if (query.areas?.length) ref = ref.where('area', 'in', query.areas);
    ref = ref.orderBy('at', 'desc').orderBy(FieldPath.documentId(), 'desc');
    if (query.cursor) ref = ref.startAfter(...decodeCursor(query.cursor));
    const snapshot = await ref.limit(query.limit + 1).get();
    const docs = snapshot.docs.slice(0, query.limit);
    const last = docs.at(-1);
    return {
      entries: docs.map((doc) => toEntry(doc.id, doc.data() as StoredAuditEntry)),
      nextCursor:
        snapshot.docs.length > query.limit && last
          ? encodeCursor((last.data() as StoredAuditEntry).at, last.id)
          : null,
    };
  }
}
