import type { Locale } from '../../../shared/kernel/locale';
import type { CaseStorePort } from '../ports/caseStorePort';
import type { CaseAgent } from '../types/caseAgent';
import {
  CASE_LIST_MAX,
  type CaseCause,
  type CaseLink,
  type CaseOutcome,
  type CaseQueue,
  type CaseSubject,
  type NewCaseEvent,
  type SupportCase,
} from '../types/supportCase';
import { caseEvent } from '../utils/caseEvent';
import { canSee, refundRecoveryDueAt } from '../utils/caseRules';
import { assertHoldsLink, finishLinkedCase } from '../utils/linkedCase';
import { newCase } from '../utils/newCase';

const HOUR_MS = 3_600_000;

/** O que a conferência com o Stripe, o vigia dos avisos e o job dos repasses abrem sozinhos (D56, D57). */
const KINDS = {
  refund_outside_app: {
    link: 'outside_refund',
    event: 'outside_refund_found',
    queue: 'finance',
    dueAt: refundRecoveryDueAt,
  },
  payment_unmatched: {
    link: 'unmatched_payment',
    event: 'unmatched_payment_found',
    queue: 'finance',
    dueAt: refundRecoveryDueAt,
  },
  // Compras pagas sem confirmação: não espera o prazo comum de 24 h.
  stripe_events: {
    link: 'stripe_events',
    event: 'stripe_alert',
    queue: 'ops',
    dueAt: (now: Date) => new Date(now.getTime() + HOUR_MS).toISOString(),
  },
  stripe_fees: {
    link: 'stripe_fees',
    event: 'stripe_fee_found',
    queue: 'finance',
    dueAt: refundRecoveryDueAt,
  },
  payout_refused: {
    link: 'payout_refused',
    event: 'payout_refused',
    queue: 'finance',
    dueAt: refundRecoveryDueAt,
  },
} as const satisfies Record<
  string,
  {
    link: CaseLink['type'];
    event: NewCaseEvent['type'];
    queue: CaseQueue;
    dueAt: (now: Date) => string;
  }
>;

export type PaymentCheckTopic = keyof typeof KINDS;

/** Terminam sozinhos e podem voltar: um caso resolvido não impede o próximo. */
const RECURRING: ReadonlySet<PaymentCheckTopic> = new Set([
  'stripe_events',
  'stripe_fees',
  'payout_refused',
]);

export interface PaymentCheckFinding {
  topic: PaymentCheckTopic;
  subject: CaseSubject;
  /** O pagamento no Stripe ou a conta de recebimento; no vigia, o próprio assunto. */
  linkId: string;
  /** Quem corrige e pode escrever no caso: só o parceiro, na recusa da conta dele. */
  requesterUid?: string;
  cause: CaseCause;
  /** Comprador e parceiro: conflito de interesse da equipe (AGENTS.md §7.11). */
  relatedUids: string[];
  locale: Locale;
}

export interface PaymentCheckDecision {
  staffUid: string;
  /** De lista fechada (AGENTS.md §7.10 A09). */
  reason: string;
  note: string;
}

/** A equipe encerrou e o problema é o mesmo de antes: abrir de novo avisaria a pessoa a cada rodada. */
function endedByStaff({ outcome, cause }: SupportCase, now: CaseCause): boolean {
  const since = now.facts.since;
  return outcome === 'guidance' && since !== undefined && cause?.facts.since === since;
}

const sameFacts = (a: CaseCause | null, b: CaseCause): boolean =>
  a?.code === b.code && JSON.stringify(a.facts) === JSON.stringify(b.facts);

export class CasePaymentCheckService {
  constructor(
    private readonly store: CaseStorePort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /**
   * Um caso por achado: conferir de novo o mesmo período não abre outro, nem depois de resolvido. Se o
   * valor mudou (mais uma devolução parcial), o caso aberto é atualizado ou nasce um novo.
   */
  async open(finding: PaymentCheckFinding): Promise<{ supportCase: SupportCase; opened: boolean }> {
    const now = this.now();
    const at = now.toISOString();
    const { topic, subject, linkId, cause } = finding;
    const kind = KINDS[topic];
    const found = caseEvent(kind.event, at, null, cause.facts);
    const cases = await this.casesOf(topic, subject, linkId);
    const open = cases.find((item) => item.state !== 'resolved');
    const ended = open ? undefined : cases.find((item) => endedByStaff(item, cause));
    if (ended) return { supportCase: ended, opened: false };
    const known = open ?? (RECURRING.has(topic) ? undefined : cases[0]);
    if (known && sameFacts(known.cause, cause)) return { supportCase: known, opened: false };
    if (open) {
      const supportCase = await this.store.update(open.id, (current) =>
        current.state === 'resolved'
          ? null
          : {
              // Em análise no começo, a conta pode passar a depender do parceiro: a conversa se abre aqui.
              next: {
                ...current,
                cause,
                requesterUid: current.requesterUid ?? finding.requesterUid ?? null,
                updatedAt: at,
              },
              events: [found],
            }
      );
      return { supportCase, opened: false };
    }
    const supportCase = await this.store.create(
      newCase(
        {
          topic,
          subject,
          requesterUid: finding.requesterUid ?? null,
          relatedUids: finding.relatedUids,
          locale: finding.locale,
          queue: kind.queue,
          cause,
          linked: { type: kind.link, id: linkId },
          dueAt: kind.dueAt(now),
        },
        now
      ),
      [caseEvent('opened', at, null, { topic }), found],
      []
    );
    return { supportCase, opened: true };
  }

  /** O sistema viu que o problema terminou. */
  async settle(
    topic: PaymentCheckTopic,
    subject: Pick<CaseSubject, 'type' | 'id'>,
    linkId: string,
    outcome: CaseOutcome
  ): Promise<void> {
    for (const { id, state } of await this.casesOf(topic, subject, linkId)) {
      if (state !== 'resolved') await this.finish(id, outcome);
    }
  }

  /** Os abertos deste assunto que já não estão entre os achados terminaram. */
  async settleOthers(
    topic: PaymentCheckTopic,
    stillFound: readonly string[],
    outcome: CaseOutcome
  ): Promise<void> {
    for (const { id, linked } of await this.store.listOpenByTopics([topic], CASE_LIST_MAX)) {
      if (!linked || !stillFound.includes(linked.id)) await this.finish(id, outcome);
    }
  }

  finish(
    id: string,
    outcome: CaseOutcome,
    by: PaymentCheckDecision | null = null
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

  /** O caso assumido por quem age, e o pagamento de que ele trata. */
  async held(
    agent: CaseAgent,
    id: string,
    topic: PaymentCheckTopic
  ): Promise<{ supportCase: SupportCase; linkId: string }> {
    return assertHoldsLink(await this.store.get(id), agent, KINDS[topic].link);
  }

  /** Abertos destes assuntos que a pessoa pode abrir, do prazo mais próximo. */
  async listOpen(agent: CaseAgent, topics: readonly PaymentCheckTopic[]): Promise<SupportCase[]> {
    const cases = await this.store.listOpenByTopics(topics, CASE_LIST_MAX);
    return cases
      .filter((item) => canSee(item, agent))
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  }

  private async casesOf(
    topic: PaymentCheckTopic,
    subject: Pick<CaseSubject, 'type' | 'id'>,
    linkId: string
  ): Promise<SupportCase[]> {
    const cases = await this.store.listBySubject(subject.type, subject.id, CASE_LIST_MAX);
    return cases.filter((item) => item.topic === topic && item.linked?.id === linkId);
  }
}
