import { CaseworkError } from '../errors/caseworkError';
import type { CaseChange } from '../ports/caseStorePort';
import { resolvedFields } from '../services/caseDeskService';
import type { CaseAgent } from '../types/caseAgent';
import type { CaseLink, CaseOutcome, NewCaseEvent, SupportCase } from '../types/supportCase';
import { caseEvent } from './caseEvent';
import { assertHolds } from './caseRules';

/** Fim de um caso que o sistema abriu; repetir não muda nada. Quem reabre é outro aviso do banco. */
export function finishLinkedCase(
  current: SupportCase,
  now: Date,
  end: {
    outcome: CaseOutcome;
    staffUid?: string | null;
    events?: Pick<NewCaseEvent, 'type' | 'params'>[];
    params?: NewCaseEvent['params'];
  }
): CaseChange | null {
  if (current.state === 'resolved') return null;
  const at = now.toISOString();
  const { outcome, staffUid = null, events = [], params = {} } = end;
  return {
    next: { ...current, ...resolvedFields(outcome, now), reopenUntil: null, updatedAt: at },
    events: [
      ...events.map((event) => caseEvent(event.type, at, staffUid, event.params)),
      caseEvent('resolved', at, staffUid, { outcome, ...params }),
    ],
  };
}

/** Quem age num caso destes: com ele assumido, e só no assunto certo. */
export function assertHoldsLink(
  supportCase: SupportCase | null,
  agent: CaseAgent,
  type: CaseLink['type']
): { supportCase: SupportCase; linkId: string } {
  if (!supportCase) throw new CaseworkError('CASE_NOT_FOUND', 'Atendimento não encontrado.');
  assertHolds(supportCase, agent);
  if (supportCase.linked?.type !== type) {
    throw new CaseworkError('CASE_QUEUE_INVALID', 'Esta ação não vale para este caso.');
  }
  return { supportCase, linkId: supportCase.linked.id };
}
