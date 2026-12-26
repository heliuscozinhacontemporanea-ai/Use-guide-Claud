import { adminDb } from '../../../infrastructure/firebase/adminClient';
import type { RefundRecoveryRepositoryPort } from '../ports/refundRecoveryRepositoryPort';
import type { RefundRecovery } from '../types/refundRecovery';

const RECOVERIES = 'refundRecoveries';

/** Coleção só de backend (`allow read, write: if false`, AGENTS.md §6.2). */
export class FirestoreRefundRecoveryAdapter implements RefundRecoveryRepositoryPort {
  async get(id: string): Promise<RefundRecovery | null> {
    const snapshot = await adminDb.collection(RECOVERIES).doc(id).get();
    return snapshot.exists ? (snapshot.data() as RefundRecovery) : null;
  }

  async upsert(
    id: string,
    change: (current: RefundRecovery | null) => RefundRecovery | null
  ): Promise<RefundRecovery | null> {
    const ref = adminDb.collection(RECOVERIES).doc(id);
    return adminDb.runTransaction(async (tx) => {
      const snapshot = await tx.get(ref);
      const current = snapshot.exists ? (snapshot.data() as RefundRecovery) : null;
      const next = change(current);
      if (!next) return current;
      tx.set(ref, next);
      return next;
    });
  }

  async listByRecipient(recipientUid: string, limit: number): Promise<RefundRecovery[]> {
    const snapshot = await adminDb
      .collection(RECOVERIES)
      .where('recipientUid', '==', recipientUid)
      .orderBy('failedAt', 'desc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => doc.data() as RefundRecovery);
  }

  async listByPayment(paymentIntentId: string, limit: number): Promise<RefundRecovery[]> {
    const snapshot = await adminDb
      .collection(RECOVERIES)
      .where('paymentIntentId', '==', paymentIntentId)
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => doc.data() as RefundRecovery);
  }

  async isTransactionCodeUsed(transactionCode: string, exceptId: string): Promise<boolean> {
    const snapshot = await adminDb
      .collection(RECOVERIES)
      .where('payment.transactionCode', '==', transactionCode)
      .limit(2)
      .get();
    return snapshot.docs.some((doc) => doc.id !== exceptId);
  }

  async listKeysToErase(nowIso: string, limit: number): Promise<RefundRecovery[]> {
    const snapshot = await adminDb
      .collection(RECOVERIES)
      .where('eraseKeyAt', '<=', nowIso)
      .orderBy('eraseKeyAt', 'asc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => doc.data() as RefundRecovery);
  }
}
