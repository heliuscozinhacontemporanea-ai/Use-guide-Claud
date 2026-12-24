import type { Locale } from '../../../shared/kernel/locale';
import type { CaseStorePort } from '../ports/caseStorePort';
import type { CaseAgent } from '../types/caseAgent';
import type { DisputeAcceptReason } from '../types/caseReasons';
import {
  CASE_LIST_MAX,
  type CaseLink,
  type CaseOutcome,
  type CaseSubject,
  type NewCaseEvent,
  type SupportCase,
} from '../types/supportCase';
import { caseEvent } from '../utils/caseEvent';
import { backToWork, refundRecoveryDueAt } from '../utils/caseRules';
import { assertHoldsLink, finishLinkedCase } from '../utils/linkedCase';
import { newCase } from '../utils/newCase';

const EVENTS_LIMIT = 200;

export interface DisputeCaseStart {
  linked: CaseLink;
  subject: CaseSubject;
  /** Quem vendeu conversa neste caso; o comprador fala com o próprio banco. */
  sellerUid: string | null;
  relatedUids: readonly string[];
  locale: Locale;
  amountMinor: number;
  /** Prazo do banco para a defesa ou, sem defesa possível, o do parceiro. */
  dueAt: string;
}

/**
 * Caso do Financeiro para a compra contestada no banco (D56). O dinheiro e a defesa são do `payment`; aqui
 * ficam com quem está, a conversa com o parceiro e o que aconteceu.
 */
export class CaseDisputeService {
  constructor(
    private readonly store: CaseStorePort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** Um caso por contestação, mesmo se o aviso do Stripe chegar duas vezes. */
  async open(input: DisputeCaseStart): Promise<SupportCase> {
    const { type, id } = input.subject;
    const existing = (await this.store.listBySubject(type, id, CASE_LIST_MAX)).find(
      (item) => item.linked?.id === input.linked.id
    );
    if (existing) return existing;
    const now = this.now();
    const at = now.toISOString();
    return this.store.create(
      newCase(
        {
          topic: 'dispute',
          subject: input.subject,
          requesterUid: input.sellerUid,
          relatedUids: input.relatedUids,
          locale: input.locale,
          queue: 'finance',
          linked: input.linked,
          dueAt: input.dueAt,
        },
        now
      ),
      [
        caseEvent('opened', at, null, { topic: 'dispute' }),
        caseEvent('dispute_opened', at, null, { amountMinor: input.amountMinor }),
      ],
      []
    );
  }

  /** O parceiro já escreveu: o que ele disse precisa ser lido antes de decidir. */
  async partnerRepliedAt(id: string): Promise<string | null> {
    const messages = await this.store.listMessages(id, 'requester', CASE_LIST_MAX);
    return messages.find((message) => message.from === 'person')?.at ?? null;
  }

  /** `addition`: o que a equipe acrescentou à defesa, para o histórico mostrar o que foi ao banco. */
  defended(agent: CaseAgent, id: string, addition: string): Promise<SupportCase> {
    const params: NewCaseEvent['params'] = addition ? { note: addition } : {};
    return this.move(id, agent.uid, 'dispute_defended', params, () => WAITING_BANK);
  }

  accepted(
    agent: CaseAgent,
    id: string,
    reason: DisputeAcceptReason,
    note: string
  ): Promise<SupportCase> {
    const params = { reason, ...(note ? { note } : {}) };
    return this.move(id, agent.uid, 'dispute_accepted', params, () => WAITING_BANK);
  }

  /**
   * O banco deu razão ao comprador, e a equipe ainda decide quem fica sem o valor. O Stripe avisa a mesma
   * decisão mais de uma vez: o histórico mostra uma.
   */
  async returnedByBank(
    id: string,
    amountMinor: number,
    partnerReplyDueAt: string
  ): Promise<SupportCase | null> {
    const events = await this.store.listEvents(id, EVENTS_LIMIT);
    if (events.some((event) => event.type === 'dispute_returned')) return this.store.get(id);
    const now = this.now();
    const dueAt =
      partnerReplyDueAt > now.toISOString() ? partnerReplyDueAt : refundRecoveryDueAt(now);
    return this.move(id, null, 'dispute_returned', { amountMinor }, (current) => ({
      ...backToWork(current),
      dueAt,
    }));
  }

  finish(
    id: string,
    outcome: Extract<CaseOutcome, 'dispute_won' | 'dispute_platform_pays' | 'dispute_partner_pays'>,
    by: { staffUid: string; reason: string; note: string } | null
  ): Promise<SupportCase> {
    const now = this.now();
    return this.store.update(id, (current) =>
      finishLinkedCase(current, now, {
        outcome,
        staffUid: by?.staffUid ?? null,
        params: by ? { reason: by.reason, ...(by.note ? { note: by.note } : {}) } : {},
      })
    );
  }

  async held(agent: CaseAgent, id: string): Promise<{ supportCase: SupportCase; linkId: string }> {
    return assertHoldsLink(await this.store.get(id), agent, 'dispute');
  }

  private move(
    id: string,
    staffUid: string | null,
    event: NewCaseEvent['type'],
    params: NewCaseEvent['params'],
    to: (current: SupportCase) => Partial<Pick<SupportCase, 'state' | 'waitingFor' | 'dueAt'>>
  ): Promise<SupportCase> {
    const at = this.now().toISOString();
    return this.store.update(id, (current) =>
      current.state === 'resolved'
        ? null
        : {
            next: { ...current, ...to(current), updatedAt: at },
            events: [caseEvent(event, at, staffUid, params)],
          }
    );
  }
}

const WAITING_BANK = { state: 'waiting', waitingFor: 'bank' } as const;
