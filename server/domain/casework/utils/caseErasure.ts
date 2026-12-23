import type { CaseThread, SupportCase } from '../types/supportCase';

/** Conversas da pessoa num caso: a de quem pediu ajuda e a de quem recebeu o ingresso. */
export function threadsOfPerson(current: SupportCase, uid: string): CaseThread[] {
  return [
    ...(current.requesterUid === uid ? (['requester'] as const) : []),
    ...(current.returnRequest?.receiverUid === uid ? (['receiver'] as const) : []),
  ];
}

/** Exclusão de conta (§7.5): o caso fica como registro da decisão, sem ligação com a pessoa. */
export function withoutPerson(current: SupportCase, uid: string): SupportCase {
  const others = (uids: string[]) => uids.filter((candidate) => candidate !== uid);
  // O @ de quem estava com o ingresso entra na causa; sai quando a conta dessa pessoa é excluída.
  const { username: _username, ...facts } = current.cause?.facts ?? {};
  return {
    ...current,
    cause:
      current.cause && uid !== current.requesterUid ? { ...current.cause, facts } : current.cause,
    requesterUid: current.requesterUid === uid ? null : current.requesterUid,
    participantUids: others(current.participantUids),
    relatedUids: others(current.relatedUids),
    returnRequest:
      current.returnRequest?.receiverUid === uid
        ? { ...current.returnRequest, receiverUid: '' }
        : current.returnRequest,
  };
}
