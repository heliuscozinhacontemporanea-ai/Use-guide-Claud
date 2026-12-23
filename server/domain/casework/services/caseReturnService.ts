import type { Locale } from '../../../shared/kernel/locale';
import { CaseworkError } from '../errors/caseworkError';
import { returnRequestTextOf } from '../i18n/readyReplies';
import type { CaseStorePort } from '../ports/caseStorePort';
import type { CaseAgent } from '../types/caseAgent';
import type { ManualReturnReason, ReturnRequestReason } from '../types/caseReasons';
import type { CaseReturnRequest, ReturnRequestHours, SupportCase } from '../types/supportCase';
import { caseEvent } from '../utils/caseEvent';
import { assertHolds, returnDueAt } from '../utils/caseRules';
import { resolvedFields } from './caseDeskService';

const OPEN_REQUEST: readonly CaseReturnRequest['status'][] = ['asked', 'answered', 'expired'];

export interface AskReturnInput {
  ticketId: string;
  position: number;
  receiverUid: string;
  hours: ReturnRequestHours;
  reason: ReturnRequestReason;
  /** Idioma de quem recebeu: o pedido sai pronto nele, com o prazo. */
  receiverLocale: Locale;
}

/** Ingresso contestado (D54, decisão 4): pedir de volta, esperar e, sem resposta, devolver pela equipe. */
export class CaseReturnService {
  constructor(
    private readonly store: CaseStorePort,
    private readonly now: () => Date = () => new Date()
  ) {}

  ask(agent: CaseAgent, id: string, input: AskReturnInput): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    return this.store.update(id, (current) => {
      assertHolds(current, agent);
      if (agent.declaredUids.includes(input.receiverUid)) {
        throw new CaseworkError('CONFLICT_OF_INTEREST', 'Quem recebeu é uma conta sua.');
      }
      if (current.returnRequest && OPEN_REQUEST.includes(current.returnRequest.status)) {
        throw new CaseworkError(
          'RETURN_ALREADY_ASKED',
          'A devolução deste ingresso já foi pedida.'
        );
      }
      const dueAt = returnDueAt(now, input.hours, current.subject.startsAt);
      return {
        next: {
          ...current,
          state: 'waiting',
          waitingFor: 'receiver',
          participantUids: [...new Set([...current.participantUids, input.receiverUid])],
          relatedUids: [...new Set([...current.relatedUids, input.receiverUid])],
          returnRequest: {
            ticketId: input.ticketId,
            position: input.position,
            receiverUid: input.receiverUid,
            reason: input.reason,
            askedBy: agent.uid,
            askedAt: at,
            dueAt,
            status: 'asked',
          },
          updatedAt: at,
        },
        events: [
          caseEvent('return_asked', at, agent.uid, {
            position: input.position,
            dueAt,
            reason: input.reason,
          }),
        ],
        messages: [
          {
            thread: 'receiver',
            from: 'team',
            authorUid: agent.uid,
            teamName: agent.name,
            text: returnRequestTextOf(current.subject, input.receiverLocale, {
              position: input.position,
              dueAt,
            }),
            at,
          },
        ],
      };
    });
  }

  /** Quem recebeu devolveu pelo app: o caso termina sozinho. `null` quando ninguém tinha pedido. */
  async returned(ticketId: string): Promise<SupportCase | null> {
    const found = await this.store.findByReturnTicket(ticketId);
    if (!found) return null;
    const now = this.now();
    const at = now.toISOString();
    return this.store.update(found.id, (current) => {
      const request = current.returnRequest;
      if (!request || request.ticketId !== ticketId || !OPEN_REQUEST.includes(request.status)) {
        return null;
      }
      return {
        next: {
          ...current,
          ...resolvedFields('returned', now),
          returnRequest: { ...request, status: 'returned' },
          updatedAt: at,
        },
        events: [
          caseEvent('returned', at, null, { position: request.position }),
          caseEvent('resolved', at, null, { outcome: 'returned' }),
        ],
      };
    });
  }

  /** Sem devolução nem resposta no prazo, o caso sobe para quem pode devolver pela equipe. */
  async escalateOverdue(limit = 100): Promise<number> {
    const at = this.now().toISOString();
    const overdue = await this.store.listOverdueReturns(at, limit);
    let count = 0;
    for (const item of overdue) {
      const updated = await this.store.update(item.id, (current) => {
        const request = current.returnRequest;
        if (request?.status !== 'asked' || request.dueAt > at || current.state === 'resolved') {
          return null;
        }
        return {
          next: {
            ...current,
            queue: 'supportLead',
            previousQueue: current.queue,
            state: 'queued',
            waitingFor: null,
            assigneeUid: null,
            returnRequest: { ...request, status: 'expired' },
            updatedAt: at,
          },
          events: [
            caseEvent('return_expired', at, null, {
              position: request.position,
              to: 'supportLead',
            }),
          ],
        };
      });
      if (updated.returnRequest?.status === 'expired') count += 1;
    }
    return count;
  }

  /** O pedido que a devolução pela equipe executa; antes do prazo ou da resposta, não há decisão a tomar. */
  async pendingManualReturn(
    agent: CaseAgent,
    id: string
  ): Promise<{ supportCase: SupportCase; request: CaseReturnRequest }> {
    const supportCase = await this.store.get(id);
    if (!supportCase) throw new CaseworkError('CASE_NOT_FOUND', 'Atendimento não encontrado.');
    assertHolds(supportCase, agent);
    const request = supportCase.returnRequest;
    if (!request || !OPEN_REQUEST.includes(request.status)) {
      throw new CaseworkError(
        'RETURN_NOT_ASKED',
        'Peça a devolução antes de devolver pela equipe.'
      );
    }
    if (request.status === 'asked' && request.dueAt > this.now().toISOString()) {
      throw new CaseworkError(
        'RETURN_STILL_OPEN',
        'Quem recebeu ainda está no prazo para responder.'
      );
    }
    return { supportCase, request };
  }

  finishManualReturn(
    agent: CaseAgent,
    id: string,
    input: { reason: ManualReturnReason; note: string }
  ): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    return this.store.update(id, (current) => {
      const request = current.returnRequest;
      if (!request || request.status === 'returned') return null;
      return {
        next: {
          ...current,
          ...resolvedFields('returned_by_team', now),
          returnRequest: { ...request, status: 'returned' },
          updatedAt: at,
        },
        events: [
          caseEvent('returned_by_team', at, agent.uid, {
            position: request.position,
            reason: input.reason,
            note: input.note,
          }),
          caseEvent('resolved', at, agent.uid, { outcome: 'returned_by_team' }),
        ],
      };
    });
  }
}
