import type { Transaction } from 'firebase-admin/firestore';
import type { PublicCodeKind } from '../../shared/kernel/publicCode';
import type {
  PublicCodeEntry,
  PublicCodeIndexPort,
  PublicCodeTarget,
} from '../../shared/kernel/publicCodeIndex';
import { randomPublicCode } from '../crypto/randomPublicCode';
import { adminDb } from './adminClient';

// Coleção só do backend (rules `if false`): o número é o ID, então dois iguais são impossíveis.
const COLLECTION = 'publicCodes';
const MAX_DRAWS = 10;

export interface PublicCodeDraft {
  code: string;
  /** Grava o número; chamar junto das outras escritas, depois de todas as leituras. */
  claim(target: PublicCodeTarget, refId: string, createdAt: string, attemptKey?: string): void;
}

/** Sorteia um número livre dentro da transação da compra. É leitura: vem antes de qualquer escrita. */
export async function drawPublicCode(
  tx: Transaction,
  kind: PublicCodeKind = 'purchase'
): Promise<PublicCodeDraft> {
  for (let draw = 0; draw < MAX_DRAWS; draw += 1) {
    const code = randomPublicCode(kind);
    const ref = adminDb.collection(COLLECTION).doc(code);
    if (!(await tx.get(ref)).exists) {
      return {
        code,
        claim: (target, refId, createdAt, attemptKey) => {
          tx.create(ref, { target, refId, createdAt, ...(attemptKey ? { attemptKey } : {}) });
        },
      };
    }
  }
  throw new Error('Não foi possível sortear um número livre.');
}

/** Para o que ainda não tem registro próprio na hora da cobrança (plano): a mesma tentativa, o mesmo número. */
export async function publicCodeForAttempt(
  target: PublicCodeTarget,
  refId: string,
  attemptKey: string
): Promise<string> {
  return adminDb.runTransaction(async (tx) => {
    const previous = await tx.get(
      adminDb
        .collection(COLLECTION)
        .where('refId', '==', refId)
        .where('attemptKey', '==', attemptKey)
        .limit(1)
    );
    const [found] = previous.docs;
    if (found) return found.id;
    const number = await drawPublicCode(tx);
    number.claim(target, refId, new Date().toISOString(), attemptKey);
    return number.code;
  });
}

export class FirestorePublicCodeIndex implements PublicCodeIndexPort {
  async find(code: string): Promise<PublicCodeEntry | null> {
    const snapshot = await adminDb.collection(COLLECTION).doc(code).get();
    const data = snapshot.data();
    if (!data) return null;
    return {
      code,
      target: data.target as PublicCodeTarget,
      refId: String(data.refId ?? ''),
      createdAt: String(data.createdAt ?? ''),
    };
  }
}
