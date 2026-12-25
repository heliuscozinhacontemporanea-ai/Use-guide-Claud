import { adminDb } from '../../../infrastructure/firebase/adminClient';
import type { PaymentMonitorRepositoryPort } from '../ports/paymentMonitorRepositoryPort';
import type { PaymentCheckDay, StripeWatchState } from '../types/paymentMonitor';

const CHECKS = 'paymentChecks';

/** Coleções só de backend (`allow read, write: if false`, AGENTS.md §6.2). */
export class FirestorePaymentMonitorAdapter implements PaymentMonitorRepositoryPort {
  async getWatch(): Promise<StripeWatchState | null> {
    const snapshot = await this.watchRef().get();
    return snapshot.exists ? (snapshot.data() as StripeWatchState) : null;
  }

  async saveWatch(state: StripeWatchState): Promise<void> {
    await this.watchRef().set(state);
  }

  async listChecks(limit: number): Promise<PaymentCheckDay[]> {
    const snapshot = await adminDb.collection(CHECKS).orderBy('day', 'desc').limit(limit).get();
    return snapshot.docs.map((doc) => doc.data() as PaymentCheckDay);
  }

  updateCheck(
    day: string,
    change: (current: PaymentCheckDay | null) => PaymentCheckDay
  ): Promise<PaymentCheckDay> {
    const ref = adminDb.collection(CHECKS).doc(day);
    return adminDb.runTransaction(async (tx) => {
      const snapshot = await tx.get(ref);
      const next = change(snapshot.exists ? (snapshot.data() as PaymentCheckDay) : null);
      tx.set(ref, next);
      return next;
    });
  }

  private watchRef() {
    return adminDb.collection('paymentMonitor').doc('stripeEvents');
  }
}
