import { adminDb } from '../../../infrastructure/firebase/adminClient';
import type { DisputeRepositoryPort } from '../ports/disputeRepositoryPort';
import type { PaymentDispute } from '../types/paymentDispute';

const DISPUTES = 'paymentDisputes';

/** Coleção só de backend (`allow read, write: if false`, AGENTS.md §6.2). */
export class FirestoreDisputeAdapter implements DisputeRepositoryPort {
  async get(id: string): Promise<PaymentDispute | null> {
    const snapshot = await adminDb.collection(DISPUTES).doc(id).get();
    return snapshot.exists ? (snapshot.data() as PaymentDispute) : null;
  }

  async upsert(
    id: string,
    change: (current: PaymentDispute | null) => PaymentDispute | null
  ): Promise<PaymentDispute | null> {
    const ref = adminDb.collection(DISPUTES).doc(id);
    return adminDb.runTransaction(async (tx) => {
      const snapshot = await tx.get(ref);
      const current = snapshot.exists ? (snapshot.data() as PaymentDispute) : null;
      const next = change(current);
      if (!next) return current;
      tx.set(ref, next);
      return next;
    });
  }

  listByBuyer(buyerUid: string, limit: number): Promise<PaymentDispute[]> {
    return this.listByPerson('buyerUid', buyerUid, limit);
  }

  listBySeller(sellerUid: string, limit: number): Promise<PaymentDispute[]> {
    return this.listByPerson('sellerUid', sellerUid, limit);
  }

  async listByPayment(paymentIntentId: string, limit: number): Promise<PaymentDispute[]> {
    const snapshot = await adminDb
      .collection(DISPUTES)
      .where('paymentIntentId', '==', paymentIntentId)
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => doc.data() as PaymentDispute);
  }

  async listOverdueReplies(nowIso: string, limit: number): Promise<PaymentDispute[]> {
    const snapshot = await adminDb
      .collection(DISPUTES)
      .where('status', '==', 'deciding')
      .where('partnerReplyDueAt', '<=', nowIso)
      .orderBy('partnerReplyDueAt', 'asc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => doc.data() as PaymentDispute);
  }

  private async listByPerson(
    field: 'buyerUid' | 'sellerUid',
    uid: string,
    limit: number
  ): Promise<PaymentDispute[]> {
    const snapshot = await adminDb
      .collection(DISPUTES)
      .where(field, '==', uid)
      .orderBy('openedAt', 'desc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => doc.data() as PaymentDispute);
  }
}
