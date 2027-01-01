import { FieldPath, type Transaction } from 'firebase-admin/firestore';
import { adminDb } from '../../../infrastructure/firebase/adminClient';
import { drawPublicCode } from '../../../infrastructure/firebase/publicCodes';
import { CaseworkError } from '../errors/caseworkError';
import type {
  CaseChange,
  CaseListQuery,
  CasePage,
  CaseStorePort,
  NewCase,
} from '../ports/caseStorePort';
import type {
  CaseEvent,
  CaseMessage,
  CaseSubject,
  CaseThread,
  CaseTopic,
  NewCaseEvent,
  NewCaseMessage,
  SupportCase,
} from '../types/supportCase';
import { threadsOfPerson, withoutPerson } from '../utils/caseErasure';
import { type StoredCase, toCase, toEvent, toMessage, toStoredCase } from './caseMapper';

const COLLECTION = 'cases';
const ERASE_BATCH = 300;

function caseRef(id: string) {
  return adminDb.collection(COLLECTION).doc(id);
}

function writeTrail(
  tx: Transaction,
  id: string,
  events: NewCaseEvent[] = [],
  messages: NewCaseMessage[] = []
): void {
  // `seq` mantém a ordem de quem é gravado no mesmo instante.
  events.forEach((event, seq) => {
    tx.create(caseRef(id).collection('events').doc(), { ...event, seq });
  });
  messages.forEach((message) => {
    tx.create(caseRef(id).collection('messages').doc(), message);
  });
}

/** `cases` e subcoleções: só o servidor lê e grava (`allow read, write: if false`). */
export class FirestoreCaseStore implements CaseStorePort {
  create(input: NewCase, events: NewCaseEvent[], messages: NewCaseMessage[]): Promise<SupportCase> {
    return adminDb.runTransaction(async (tx) => {
      const number = await drawPublicCode(tx, 'case');
      const ref = adminDb.collection(COLLECTION).doc();
      const supportCase: SupportCase = { ...input, id: ref.id, code: number.code };
      number.claim('case', ref.id, input.createdAt);
      tx.create(ref, toStoredCase(supportCase));
      writeTrail(tx, ref.id, events, messages);
      return supportCase;
    });
  }

  async get(id: string): Promise<SupportCase | null> {
    const snapshot = await caseRef(id).get();
    return snapshot.exists ? toCase(snapshot.id, snapshot.data() as StoredCase) : null;
  }

  update(id: string, change: (current: SupportCase) => CaseChange | null): Promise<SupportCase> {
    return adminDb.runTransaction(async (tx) => {
      const snapshot = await tx.get(caseRef(id));
      if (!snapshot.exists) {
        throw new CaseworkError('CASE_NOT_FOUND', 'Atendimento não encontrado.');
      }
      const current = toCase(snapshot.id, snapshot.data() as StoredCase);
      const result = change(current);
      if (!result) return current;
      tx.set(snapshot.ref, toStoredCase(result.next));
      writeTrail(tx, id, result.events, result.messages);
      return result.next;
    });
  }

  async listByParticipant(uid: string, limit: number): Promise<SupportCase[]> {
    const snapshot = await adminDb
      .collection(COLLECTION)
      .where('participantUids', 'array-contains', uid)
      .orderBy('updatedAt', 'desc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => toCase(doc.id, doc.data() as StoredCase));
  }

  async listBySubject(
    type: CaseSubject['type'],
    id: string,
    limit: number
  ): Promise<SupportCase[]> {
    const snapshot = await adminDb
      .collection(COLLECTION)
      .where('subject.type', '==', type)
      .where('subject.id', '==', id)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => toCase(doc.id, doc.data() as StoredCase));
  }

  async listOpenByTopics(topics: readonly CaseTopic[], limit: number): Promise<SupportCase[]> {
    const snapshot = await adminDb
      .collection(COLLECTION)
      .where('topic', 'in', [...topics])
      .where('state', 'in', ['queued', 'claimed', 'waiting'])
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => toCase(doc.id, doc.data() as StoredCase));
  }

  /** Pelo prazo mais próximo; os resolvidos, do mais recente para o mais antigo. */
  async listForStaff(query: CaseListQuery): Promise<CasePage> {
    const resolved = query.states.length === 1 && query.states[0] === 'resolved';
    let ref = adminDb
      .collection(COLLECTION)
      .where('queue', 'in', [...query.queues])
      .where('state', 'in', [...query.states]);
    if (query.assigneeUid) ref = ref.where('assigneeUid', '==', query.assigneeUid);
    let ordered = ref
      .orderBy(resolved ? 'resolvedAt' : 'dueAt', resolved ? 'desc' : 'asc')
      .orderBy(FieldPath.documentId(), resolved ? 'desc' : 'asc');
    if (query.cursor) {
      const last = await caseRef(query.cursor).get();
      if (last.exists) {
        const stored = last.data() as StoredCase;
        ordered = ordered.startAfter(resolved ? stored.resolvedAt : stored.dueAt, last.id);
      }
    }
    const snapshot = await ordered.limit(query.limit + 1).get();
    const docs = snapshot.docs.slice(0, query.limit);
    return {
      cases: docs.map((doc) => toCase(doc.id, doc.data() as StoredCase)),
      nextCursor: snapshot.docs.length > query.limit ? (docs[docs.length - 1]?.id ?? null) : null,
    };
  }

  async listOverdueReturns(nowIso: string, limit: number): Promise<SupportCase[]> {
    const snapshot = await adminDb
      .collection(COLLECTION)
      .where('returnStatus', '==', 'asked')
      .where('returnDueAt', '<=', nowIso)
      .orderBy('returnDueAt', 'asc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => toCase(doc.id, doc.data() as StoredCase));
  }

  async findByReturnTicket(ticketId: string): Promise<SupportCase | null> {
    const snapshot = await adminDb
      .collection(COLLECTION)
      .where('returnTicketId', '==', ticketId)
      .limit(1)
      .get();
    const [doc] = snapshot.docs;
    return doc ? toCase(doc.id, doc.data() as StoredCase) : null;
  }

  async listEvents(id: string, limit: number): Promise<CaseEvent[]> {
    const snapshot = await caseRef(id)
      .collection('events')
      .orderBy('at', 'asc')
      .orderBy('seq', 'asc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => {
      const { seq: _seq, ...event } = doc.data() as NewCaseEvent & { seq: number };
      return toEvent(doc.id, event);
    });
  }

  async listMessages(id: string, thread: CaseThread, limit: number): Promise<CaseMessage[]> {
    const snapshot = await caseRef(id)
      .collection('messages')
      .where('thread', '==', thread)
      .orderBy('at', 'desc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => toMessage(doc.id, doc.data() as NewCaseMessage)).reverse();
  }

  async erasePerson(uid: string): Promise<number> {
    let count = 0;
    for (;;) {
      const snapshot = await adminDb
        .collection(COLLECTION)
        .where('relatedUids', 'array-contains', uid)
        .limit(20)
        .get();
      if (snapshot.empty) return count;
      for (const doc of snapshot.docs) {
        await this.eraseFromCase(doc.id, uid);
        count += 1;
      }
    }
  }

  /** A conversa da pessoa sai inteira, com o que a equipe escreveu para ela; o caso perde só o uid. */
  private async eraseFromCase(id: string, uid: string): Promise<void> {
    const snapshot = await caseRef(id).get();
    if (!snapshot.exists) return;
    const current = toCase(snapshot.id, snapshot.data() as StoredCase);
    for (const thread of threadsOfPerson(current, uid)) {
      for (;;) {
        const messages = await caseRef(id)
          .collection('messages')
          .where('thread', '==', thread)
          .limit(ERASE_BATCH)
          .get();
        if (messages.empty) break;
        const batch = adminDb.batch();
        for (const message of messages.docs) batch.delete(message.ref);
        await batch.commit();
      }
    }
    await this.update(id, (latest) => ({ next: withoutPerson(latest, uid) }));
  }
}
