import { CaseworkError } from '../errors/caseworkError';
import type { CaseStorePort } from '../ports/caseStorePort';
import type { CaseAgent } from '../types/caseAgent';
import type { AppFailureReason } from '../types/caseReasons';
import { REFUND_APPROVAL_HOURS, type SupportCase } from '../types/supportCase';
import { caseEvent } from '../utils/caseEvent';
import { assertHolds } from '../utils/caseRules';
import { resolvedFields } from './caseDeskService';

/** Daqui para cima, o reembolso pede duas pessoas (D44 §4.6). */
export const SECOND_PERSON_FROM_MINOR = 2_000_000;

export type RefundStep = 'execute' | 'confirm_alone' | 'awaiting_second_person';

/** Reembolso integral por falha do app (D54, decisão 5): alçada, segunda pessoa e fim do caso. */
export class CaseRefundService {
  constructor(
    private readonly store: CaseStorePort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** `limitMinor`: até quanto a pessoa decide sozinha; `null` é sem teto (Aprovador financeiro). */
  async plan(
    agent: CaseAgent,
    id: string,
    input: { amountMinor: number; limitMinor: number | null }
  ): Promise<{ supportCase: SupportCase; step: RefundStep }> {
    const supportCase = await this.store.get(id);
    if (!supportCase) throw new CaseworkError('CASE_NOT_FOUND', 'Atendimento não encontrado.');
    assertHolds(supportCase, agent);
    if (input.amountMinor <= 0) {
      throw new CaseworkError('REFUND_NOT_AVAILABLE', 'Esta compra não tem valor a devolver.');
    }
    if (input.limitMinor !== null && input.amountMinor > input.limitMinor) {
      throw new CaseworkError(
        'REFUND_ABOVE_LIMIT',
        'O valor passa da sua alçada: encaminhe o caso.'
      );
    }
    if (input.amountMinor < SECOND_PERSON_FROM_MINOR) return { supportCase, step: 'execute' };
    const pending = supportCase.refundApproval;
    const valid = pending && pending.expiresAt > this.now().toISOString();
    if (!valid || pending.amountMinor !== input.amountMinor) {
      return { supportCase, step: 'awaiting_second_person' };
    }
    return { supportCase, step: pending.requestedBy === agent.uid ? 'confirm_alone' : 'execute' };
  }

  /** Primeira das duas pessoas: o caso volta para a fila de quem aprova, por 24 h. */
  requestApproval(
    agent: CaseAgent,
    id: string,
    input: { amountMinor: number; reason: AppFailureReason }
  ): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    return this.store.update(id, (current) => {
      assertHolds(current, agent);
      return {
        next: {
          ...current,
          queue: 'financeApprover',
          previousQueue: current.queue,
          state: 'queued',
          waitingFor: null,
          assigneeUid: null,
          refundApproval: {
            requestedBy: agent.uid,
            requestedAt: at,
            expiresAt: new Date(now.getTime() + REFUND_APPROVAL_HOURS * 3_600_000).toISOString(),
            amountMinor: input.amountMinor,
            reason: input.reason,
          },
          updatedAt: at,
        },
        events: [
          caseEvent('refund_requested', at, agent.uid, {
            amountMinor: input.amountMinor,
            reason: input.reason,
          }),
        ],
      };
    });
  }

  finish(
    agent: CaseAgent,
    id: string,
    input: { amountMinor: number; reason: AppFailureReason }
  ): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    return this.store.update(id, (current) => {
      if (current.outcome === 'app_failure_refund') return null;
      return {
        next: { ...current, ...resolvedFields('app_failure_refund', now), updatedAt: at },
        events: [
          caseEvent('refunded', at, agent.uid, {
            amountMinor: input.amountMinor,
            reason: input.reason,
          }),
          caseEvent('resolved', at, agent.uid, { outcome: 'app_failure_refund' }),
        ],
      };
    });
  }
}
