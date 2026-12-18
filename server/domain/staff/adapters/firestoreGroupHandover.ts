import type { Transaction } from 'firebase-admin/firestore';
import { adminDb } from '../../../infrastructure/firebase/adminClient';
import { groupFromDoc, groupToDoc, memberFromDoc } from '../dtos/staffPersistence';
import type { GroupHandoverWrite } from '../ports/staffStorePort';
import { GROUP_HANDOVER_MAX } from '../utils/groupOwnership';

const GROUPS = 'staffGroups';
const MEMBERS = 'staffMembers';

/**
 * Lê na transação os grupos de quem sai e as pessoas escolhidas, antes de qualquer gravação (o Firestore
 * exige as leituras primeiro). Devolve a função que confere as escolhas e grava os donos novos; ela roda
 * depois do `mutate` e antes das outras gravações, e se lançar a transação inteira é desfeita.
 */
export async function prepareGroupHandover(
  tx: Transaction,
  handover: GroupHandoverWrite | undefined
): Promise<() => void> {
  if (!handover) return () => {};
  // Um a mais que o teto: a lista cortada não bate com as escolhas e vira OWNED_GROUPS_CHANGED.
  const owned = await tx.get(
    adminDb
      .collection(GROUPS)
      .where('ownerUid', '==', handover.fromUid)
      .limit(GROUP_HANDOVER_MAX + 1)
  );
  const refs = [...new Set(handover.candidateUids)].map((uid) =>
    adminDb.collection(MEMBERS).doc(uid)
  );
  const found = refs.length > 0 ? await tx.getAll(...refs) : [];
  const groups = owned.docs.map((doc) => groupFromDoc(doc.id, doc.data()));
  const candidates = found
    .filter((snap) => snap.exists)
    .map((snap) => memberFromDoc(snap.id, snap.data() ?? {}));
  return () => {
    for (const group of handover.apply(groups, candidates)) {
      tx.set(adminDb.collection(GROUPS).doc(group.id), groupToDoc(group));
    }
  };
}
