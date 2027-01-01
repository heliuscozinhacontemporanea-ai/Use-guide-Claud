import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '../../../infrastructure/firebase/adminClient';
import type { EmailOutboxPort } from '../ports/emailPorts';
import type { PurchaseEmailEntry } from '../types/emailTypes';

const OUTBOX = 'emailOutbox';
// O envio é prova numa contestação, e as bandeiras aceitam contestar em até 540 dias da compra.
const RETENTION_MS = 540 * 24 * 60 * 60 * 1000;
const ALREADY_EXISTS = 6;

export class FirestoreEmailOutboxAdapter implements EmailOutboxPort {
  async enqueue(
    entry: Omit<PurchaseEmailEntry, 'attempts' | 'createdAt'>,
    now: Date
  ): Promise<boolean> {
    try {
      await adminDb
        .collection(OUTBOX)
        .doc(entry.id)
        .create({
          recipientUid: entry.recipientUid,
          kind: entry.kind,
          purchase: entry.purchase,
          ...(entry.refundId ? { refundId: entry.refundId } : {}),
          ...(entry.dateCanceled ? { dateCanceled: true } : {}),
          status: 'pending',
          attempts: 0,
          notBefore: Timestamp.fromDate(now),
          createdAt: now.toISOString(),
        });
      return true;
    } catch (error) {
      if ((error as { code?: number }).code === ALREADY_EXISTS) return false;
      throw error;
    }
  }

  async claimDue(now: Date, limit: number, leaseMs: number): Promise<PurchaseEmailEntry[]> {
    // Só a entrada pendente tem `notBefore`; ao terminar, o campo sai e ela deixa de aparecer aqui.
    const due = await adminDb
      .collection(OUTBOX)
      .where('notBefore', '<=', Timestamp.fromDate(now))
      .orderBy('notBefore')
      .limit(limit)
      .get();
    const claimed: PurchaseEmailEntry[] = [];
    for (const doc of due.docs) {
      const entry = await adminDb.runTransaction(async (tx) => {
        const fresh = await tx.get(doc.ref);
        const notBefore = fresh.get('notBefore') as Timestamp | undefined;
        if (!notBefore || notBefore.toMillis() > now.getTime()) return null;
        tx.update(doc.ref, { notBefore: Timestamp.fromMillis(now.getTime() + leaseMs) });
        const data = fresh.data() ?? {};
        return {
          id: fresh.id,
          recipientUid: String(data.recipientUid ?? ''),
          kind: data.kind as PurchaseEmailEntry['kind'],
          purchase: data.purchase as PurchaseEmailEntry['purchase'],
          ...(typeof data.refundId === 'string' ? { refundId: data.refundId } : {}),
          ...(data.dateCanceled === true ? { dateCanceled: true } : {}),
          createdAt: String(data.createdAt ?? ''),
          attempts: Number(data.attempts ?? 0),
        };
      });
      if (entry) claimed.push(entry);
    }
    return claimed;
  }

  async finish(id: string, outcome: 'sent' | 'skipped' | 'failed', now: Date): Promise<void> {
    await adminDb
      .collection(OUTBOX)
      .doc(id)
      .update({
        status: outcome,
        ...(outcome === 'sent' ? { sentAt: now.toISOString() } : {}),
        notBefore: FieldValue.delete(),
        expiresAt: Timestamp.fromMillis(now.getTime() + RETENTION_MS),
      });
  }

  async retryLater(id: string, attempts: number, notBefore: Date): Promise<void> {
    await adminDb
      .collection(OUTBOX)
      .doc(id)
      .update({ attempts, notBefore: Timestamp.fromDate(notBefore) });
  }

  async sentAt(id: string): Promise<string | null> {
    const sentAt = (await adminDb.collection(OUTBOX).doc(id).get()).get('sentAt');
    return typeof sentAt === 'string' ? sentAt : null;
  }

  async deleteAllForUser(uid: string): Promise<void> {
    const snap = await adminDb.collection(OUTBOX).where('recipientUid', '==', uid).get();
    const writer = adminDb.bulkWriter();
    for (const doc of snap.docs) writer.delete(doc.ref);
    await writer.close();
  }
}
