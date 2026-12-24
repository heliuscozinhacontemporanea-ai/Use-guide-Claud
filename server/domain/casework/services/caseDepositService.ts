import type { Locale } from '../../../shared/kernel/locale';
import type { CaseStorePort } from '../ports/caseStorePort';
import { CASE_LIST_MAX, type CaseSubject, type SupportCase } from '../types/supportCase';
import { caseEvent } from '../utils/caseEvent';
import { refundRecoveryDueAt } from '../utils/caseRules';
import { finishLinkedCase } from '../utils/linkedCase';
import { newCase } from '../utils/newCase';

export interface DepositRefusal {
  /** `id`: a conta de recebimento. */
  subject: CaseSubject & { type: 'payment_account' };
  ownerUid: string;
  locale: Locale;
  /** Só deste depósito. */
  amountMinor: number;
  /** Tudo o que voltou para a conta do parceiro no Stripe até aqui. */
  totalMinor: number;
  /** Motivo do banco, como código do Stripe. */
  reason: string | null;
}

/**
 * Caso do Financeiro para o depósito que o banco do parceiro devolveu (D56). Só o parceiro corrige a conta
 * bancária; o caso existe para a equipe acompanhar, e o sistema fecha quando ela é corrigida.
 */
export class CaseDepositService {
  constructor(
    private readonly store: CaseStorePort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** Um caso aberto por conta: outro depósito devolvido continua o mesmo. */
  async open(input: DepositRefusal): Promise<SupportCase> {
    const now = this.now();
    const at = now.toISOString();
    const { amountMinor, reason, totalMinor } = input;
    const refused = caseEvent('deposit_refused', at, null, {
      amountMinor,
      ...(reason ? { reason } : {}),
    });
    const cause = { code: 'deposit_refused' as const, facts: { amountMinor: totalMinor } };
    const [current] = await this.openCasesOf(input.subject.id);
    if (!current) {
      return this.store.create(
        newCase(
          {
            topic: 'deposit_refused',
            subject: input.subject,
            requesterUid: input.ownerUid,
            relatedUids: [],
            locale: input.locale,
            queue: 'finance',
            cause,
            linked: { type: 'payment_account', id: input.subject.id },
            dueAt: refundRecoveryDueAt(now),
          },
          now
        ),
        [caseEvent('opened', at, null, { topic: 'deposit_refused' }), refused],
        []
      );
    }
    // O Stripe repete avisos: só um valor novo entra no histórico.
    if (current.cause?.facts.amountMinor === totalMinor) return current;
    return this.store.update(current.id, (latest) =>
      latest.state === 'resolved'
        ? null
        : { next: { ...latest, cause, updatedAt: at }, events: [refused] }
    );
  }

  /** Fecha o que estiver aberto da conta: dois avisos ao mesmo tempo podem ter aberto mais de um. */
  async settle(accountKey: string): Promise<void> {
    const now = this.now();
    for (const { id } of await this.openCasesOf(accountKey)) {
      await this.store.update(id, (current) =>
        finishLinkedCase(current, now, { outcome: 'bank_account_fixed' })
      );
    }
  }

  private async openCasesOf(accountKey: string): Promise<SupportCase[]> {
    const cases = await this.store.listBySubject('payment_account', accountKey, CASE_LIST_MAX);
    return cases.filter((item) => item.topic === 'deposit_refused' && item.state !== 'resolved');
  }
}
