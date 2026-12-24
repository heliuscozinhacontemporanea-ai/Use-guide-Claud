import type { Locale } from '../../../shared/kernel/locale';
import { CaseworkError } from '../errors/caseworkError';
import type { CaseStorePort } from '../ports/caseStorePort';
import type { CaseAgent } from '../types/caseAgent';
import type { PixDeclineReason, PixKeyProblem } from '../types/caseReasons';
import {
  CASE_LIST_MAX,
  type CaseLink,
  type CaseOutcome,
  type CaseSubject,
  type NewCaseEvent,
  type SupportCase,
} from '../types/supportCase';
import { caseEvent } from '../utils/caseEvent';
import { assertHolds, backToWork, refundRecoveryDueAt } from '../utils/caseRules';
import { newCase } from '../utils/newCase';
import { resolvedFields } from './caseDeskService';

export interface RefundRefusal {
  linked: CaseLink;
  subject: CaseSubject;
  relatedUids: readonly string[];
  locale: Locale;
  /** Motivo, como código, para o histórico. */
  cause: string;
  /** O comprador ainda precisa informar a chave Pix. */
  needsKey: boolean;
}

type Move = Partial<Pick<SupportCase, 'state' | 'waitingFor' | 'assigneeUid' | 'queue' | 'dueAt'>>;

/**
 * Caso do Financeiro para o reembolso que não chegou ao comprador (D56). O sistema abre e fecha; aqui não há
 * conversa. O dinheiro é decidido no `payment`: o caso guarda com quem está e o que aconteceu.
 */
export class CaseRecoveryService {
  constructor(
    private readonly store: CaseStorePort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** Um caso aberto por reembolso: outra recusa continua o mesmo; depois de resolvido, nasce outro. */
  async open(input: RefundRefusal): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    const where: Move = input.needsKey
      ? { state: 'waiting', waitingFor: 'pix_key' }
      : { state: 'queued', waitingFor: null };
    const dueAt = refundRecoveryDueAt(now);
    const refused = caseEvent('refund_refused', at, null, { cause: input.cause });
    const { type, id } = input.subject;
    const current = (await this.store.listBySubject(type, id, CASE_LIST_MAX)).find(
      (item) => item.linked?.id === input.linked.id && item.state !== 'resolved'
    );
    if (!current) {
      return this.store.create(
        newCase(
          {
            topic: 'refund_rejected',
            subject: input.subject,
            requesterUid: null,
            relatedUids: input.relatedUids,
            locale: input.locale,
            queue: 'finance',
            linked: input.linked,
            dueAt,
            ...where,
          },
          now
        ),
        [caseEvent('opened', at, null, { topic: 'refund_rejected' }), refused],
        []
      );
    }
    return this.store.update(current.id, (latest) => {
      // Quem estava aprovando não continua com um caso que voltou ao começo.
      const held: SupportCase =
        latest.queue === 'financeApprover'
          ? { ...latest, queue: 'finance', assigneeUid: null }
          : latest;
      return {
        next: {
          ...held,
          ...(input.needsKey ? where : backToWork(held)),
          dueAt,
          updatedAt: at,
        },
        events: [refused],
      };
    });
  }

  keyReceived(id: string): Promise<SupportCase> {
    return this.move(id, null, 'pix_key_received', {}, (current, now) => ({
      ...backToWork(current),
      dueAt: refundRecoveryDueAt(now),
    }));
  }

  keyAskedAgain(agent: CaseAgent, id: string, reason: PixKeyProblem): Promise<SupportCase> {
    return this.move(id, agent, 'pix_key_asked_again', { reason }, () => ({
      state: 'waiting',
      waitingFor: 'pix_key',
    }));
  }

  /** Primeira das duas pessoas: o caso vai para a fila de quem aprova. */
  pixRequested(agent: CaseAgent, id: string, amountMinor: number): Promise<SupportCase> {
    return this.move(id, agent, 'pix_requested', { amountMinor }, () => ({
      queue: 'financeApprover',
      state: 'queued',
      waitingFor: null,
      assigneeUid: null,
    }));
  }

  /** Aprovado ou recusado, volta para quem pediu: é quem paga ou decide o que fazer. */
  pixDecided(
    agent: CaseAgent,
    id: string,
    decision: {
      approved: boolean;
      requestedBy: string | null;
      reason?: PixDeclineReason;
      note?: string;
    }
  ): Promise<SupportCase> {
    const { approved, requestedBy, reason, note } = decision;
    return this.move(
      id,
      agent,
      approved ? 'pix_approved' : 'pix_declined',
      { ...(reason ? { reason } : {}), ...(note ? { note } : {}) },
      () => ({
        queue: 'finance',
        state: requestedBy ? 'claimed' : 'queued',
        waitingFor: null,
        assigneeUid: requestedBy,
      })
    );
  }

  /** Recusada na hora, o caso já fica no passo seguinte; senão espera o banco. */
  retried(
    agent: CaseAgent,
    id: string,
    result: { refusedAgain: boolean; needsKey: boolean }
  ): Promise<SupportCase> {
    return this.move(id, agent, 'refund_retried', {}, (current) => {
      if (!result.refusedAgain) return { state: 'waiting', waitingFor: 'bank' };
      return result.needsKey ? { state: 'waiting', waitingFor: 'pix_key' } : backToWork(current);
    });
  }

  paidByPix(agent: CaseAgent, id: string, amountMinor: number): Promise<SupportCase> {
    return this.finish(id, 'paid_by_pix', agent.uid, [
      { type: 'pix_paid', params: { amountMinor } },
    ]);
  }

  /** O dinheiro chegou ou o banco já o devolveu pela contestação. Repetir não muda nada. */
  finish(
    id: string,
    outcome: CaseOutcome,
    staffUid: string | null = null,
    events: Pick<NewCaseEvent, 'type' | 'params'>[] = []
  ): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    return this.store.update(id, (current) =>
      current.state === 'resolved'
        ? null
        : {
            next: {
              ...current,
              ...resolvedFields(outcome, now),
              // Quem reabre é outra recusa do banco, não uma pessoa.
              reopenUntil: null,
              updatedAt: at,
            },
            events: [
              ...events.map(({ type, params }) => caseEvent(type, at, staffUid, params)),
              caseEvent('resolved', at, staffUid, { outcome }),
            ],
          }
    );
  }

  /** Quem age num caso destes: com ele assumido, e só no assunto certo. */
  async held(agent: CaseAgent, id: string): Promise<{ supportCase: SupportCase; linkId: string }> {
    const supportCase = await this.store.get(id);
    if (!supportCase) throw new CaseworkError('CASE_NOT_FOUND', 'Atendimento não encontrado.');
    assertHolds(supportCase, agent);
    if (supportCase.linked?.type !== 'refund_recovery') {
      throw new CaseworkError('CASE_QUEUE_INVALID', 'Este caso não é de reembolso recusado.');
    }
    return { supportCase, linkId: supportCase.linked.id };
  }

  /** Sem `agent`, quem move é o sistema. O dinheiro já mudou: aqui não se recusa por posse do caso. */
  private move(
    id: string,
    agent: CaseAgent | null,
    event: NewCaseEvent['type'],
    params: NewCaseEvent['params'],
    to: (current: SupportCase, now: Date) => Move
  ): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    return this.store.update(id, (current) =>
      current.state === 'resolved'
        ? null
        : {
            next: { ...current, ...to(current, now), updatedAt: at },
            events: [caseEvent(event, at, agent?.uid ?? null, params)],
          }
    );
  }
}
