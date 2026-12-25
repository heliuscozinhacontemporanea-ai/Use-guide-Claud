import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '../../../infrastructure/firebase/adminClient';
import type { SignInCodeStorePort } from '../ports/signInPorts';
import type { SignInCodeRecord } from '../types/signInCode';

const SIGN_IN_CODES = 'signInCodes';
const RETENTION_MS = 24 * 60 * 60 * 1000;

export class FirestoreSignInCodeStore implements SignInCodeStorePort {
  update<T>(
    id: string,
    change: (current: SignInCodeRecord | null) => { next: SignInCodeRecord; result: T }
  ): Promise<T> {
    const ref = adminDb.collection(SIGN_IN_CODES).doc(id);
    return adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const current = snap.exists
        ? {
            requests: (snap.get('requests') as number[] | undefined) ?? [],
            pending: (snap.get('pending') as SignInCodeRecord['pending'] | undefined) ?? null,
          }
        : null;
      const { next, result } = change(current);
      // Um palpite para um e-mail que nunca pediu código não cria documento.
      if (current || next.requests.length > 0) {
        tx.set(ref, { ...next, expiresAt: Timestamp.fromMillis(Date.now() + RETENTION_MS) });
      }
      return result;
    });
  }
}
