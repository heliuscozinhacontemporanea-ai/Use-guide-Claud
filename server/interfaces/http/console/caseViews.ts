import type { CaseDeskView } from '../../../application/usecases/support/desk/caseDeskView';
import type { CaseMessage, CasePage, SupportCase } from '../../../domain/casework';

/** Linha da lista e topo do atendimento: sem as contas ligadas ao caso, que são só do servidor. */
export function caseSummaryView(supportCase: SupportCase) {
  const { returnRequest, refundApproval, subject } = supportCase;
  return {
    id: supportCase.id,
    code: supportCase.code,
    topic: supportCase.topic,
    subject,
    queue: supportCase.queue,
    previousQueue: supportCase.previousQueue,
    state: supportCase.state,
    waitingFor: supportCase.waitingFor,
    assigneeUid: supportCase.assigneeUid,
    cause: supportCase.cause,
    dueAt: supportCase.dueAt,
    firstReplyAt: supportCase.firstReplyAt,
    returnRequest: returnRequest
      ? {
          position: returnRequest.position,
          reason: returnRequest.reason,
          askedBy: returnRequest.askedBy,
          askedAt: returnRequest.askedAt,
          dueAt: returnRequest.dueAt,
          status: returnRequest.status,
        }
      : null,
    refundApproval,
    outcome: supportCase.outcome,
    resolvedAt: supportCase.resolvedAt,
    reopenUntil: supportCase.reopenUntil,
    incidentId: supportCase.incidentId,
    parentId: supportCase.parentId,
    createdAt: supportCase.createdAt,
  };
}

export const casePageView = (page: CasePage) => ({
  cases: page.cases.map(caseSummaryView),
  nextCursor: page.nextCursor,
});

const messageView = ({ id, from, teamName, text, at }: CaseMessage) => ({
  id,
  from,
  teamName,
  text,
  at,
});

export function caseDetailView(view: CaseDeskView) {
  return {
    ...caseSummaryView(view.supportCase),
    purchase: view.purchase,
    requester: view.requester,
    receiver: view.receiver,
    staffNames: view.staffNames,
    readyReplies: view.readyReplies,
    mine: view.mine,
    canClaim: view.canClaim,
    forwardTo: view.forwardTo,
    refundRecovery: view.refundRecovery,
    dispute: view.dispute,
    outsideRefund: view.outsideRefund,
    messages: view.messages.map(messageView),
    receiverMessages: view.receiverMessages.map(messageView),
    events: view.events.map(({ id, type, at, staffUid, params }) => ({
      id,
      type,
      at,
      staffUid,
      params,
    })),
  };
}
