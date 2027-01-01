import type { DocumentData } from 'firebase-admin/firestore';
import { adminDb } from '../../../infrastructure/firebase/adminClient';
import type { PaymentAccountRepositoryPort } from '../ports/paymentAccountRepositoryPort';
import type { PaymentAccountRecord } from '../types/paymentAccount';

const ACCOUNTS = 'paymentAccounts';

function toRecord(data: DocumentData): PaymentAccountRecord {
  return data as PaymentAccountRecord;
}

/** Coleção só de backend (`allow read, write: if false`): o parceiro vê o status pela API (§6.2). */
export class FirestorePaymentAccountAdapter implements PaymentAccountRepositoryPort {
  async get(accountKey: string): Promise<PaymentAccountRecord | null> {
    const snapshot = await adminDb.collection(ACCOUNTS).doc(accountKey).get();
    return snapshot.exists ? toRecord(snapshot.data() as DocumentData) : null;
  }

  async getByStripeAccountId(stripeAccountId: string): Promise<PaymentAccountRecord | null> {
    const snapshot = await adminDb
      .collection(ACCOUNTS)
      .where('stripeAccountId', '==', stripeAccountId)
      .limit(1)
      .get();
    const doc = snapshot.docs[0];
    return doc ? toRecord(doc.data()) : null;
  }

  async listByOwner(ownerUid: string): Promise<PaymentAccountRecord[]> {
    const snapshot = await adminDb.collection(ACCOUNTS).where('ownerUid', '==', ownerUid).get();
    return snapshot.docs.map((doc) => toRecord(doc.data()));
  }

  async listWithDeadline(limit: number): Promise<PaymentAccountRecord[]> {
    // `>` com texto deixa de fora as contas com o prazo `null`.
    const snapshot = await adminDb
      .collection(ACCOUNTS)
      .where('requirementsDeadline', '>', '')
      .orderBy('requirementsDeadline', 'asc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => toRecord(doc.data()));
  }

  async listStalest(limit: number): Promise<PaymentAccountRecord[]> {
    const snapshot = await adminDb
      .collection(ACCOUNTS)
      .orderBy('updatedAt', 'asc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => toRecord(doc.data()));
  }

  async save(record: PaymentAccountRecord): Promise<void> {
    await adminDb.collection(ACCOUNTS).doc(record.accountKey).set(record);
  }
  update(
    accountKey: string,
    change: (current: PaymentAccountRecord) => PaymentAccountRecord | null
  ): Promise<PaymentAccountRecord | null> {
    const ref = adminDb.collection(ACCOUNTS).doc(accountKey);
    return adminDb.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);
      if (!snapshot.exists) return null;
      const current = toRecord(snapshot.data() as DocumentData);
      const next = change(current);
      if (next) transaction.set(ref, next);
      return next ?? current;
    });
  }
}
