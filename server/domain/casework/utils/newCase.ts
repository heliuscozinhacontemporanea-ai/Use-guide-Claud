import type { NewCase } from '../ports/caseStorePort';
import type { SupportCase } from '../types/supportCase';
import { firstReplyDueAt } from './caseRules';

type CaseStart = Pick<SupportCase, 'topic' | 'subject' | 'requesterUid' | 'locale' | 'queue'> &
  Partial<
    Pick<
      SupportCase,
      'state' | 'waitingFor' | 'assigneeUid' | 'cause' | 'parentId' | 'linked' | 'dueAt'
    >
  > & {
    relatedUids: readonly string[];
  };

/** Caso recém-aberto: tudo o que depende do andamento começa vazio. */
export function newCase(start: CaseStart, now: Date): NewCase {
  const at = now.toISOString();
  return {
    topic: start.topic,
    subject: start.subject,
    requesterUid: start.requesterUid,
    participantUids: start.requesterUid ? [start.requesterUid] : [],
    relatedUids: [
      ...new Set([...(start.requesterUid ? [start.requesterUid] : []), ...start.relatedUids]),
    ],
    locale: start.locale,
    queue: start.queue,
    previousQueue: null,
    state: start.state ?? 'queued',
    waitingFor: start.waitingFor ?? null,
    assigneeUid: start.assigneeUid ?? null,
    cause: start.cause ?? null,
    dueAt: start.dueAt ?? firstReplyDueAt(now, start.subject.startsAt),
    firstReplyAt: null,
    returnRequest: null,
    refundApproval: null,
    outcome: null,
    resolvedAt: null,
    reopenUntil: null,
    incidentId: null,
    parentId: start.parentId ?? null,
    linked: start.linked ?? null,
    createdAt: at,
    updatedAt: at,
  };
}
