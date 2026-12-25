import {
  disputeDefenseClosed,
  disputeNotFound,
  disputeWaitsPartner,
  disputeWrongStep,
} from '../errors/disputeErrors';
import type { DisputeDefense, DisputeGatewayPort } from '../ports/disputeGatewayPort';
import type { DisputeRepositoryPort } from '../ports/disputeRepositoryPort';
import type {
  BuyerDisputeView,
  DisputeOutcome,
  DisputeResult,
  PaymentDispute,
  SellerDisputeView,
} from '../types/paymentDispute';
import { partnerReplyDueAt, toBuyerDisputeView, toSellerDisputeView } from '../utils/disputeRules';

const DISPUTE_LIST_LIMIT = 50;

/** A venda contestada, como a aplicação a encontrou. */
export interface DisputedSale {
  paymentIntentId: string;
  referenceType: string;
  referenceId: string;
  buyerUid: string | null;
  sellerUid: string | null;
  title: string;
  code: string;
  units: number;
  timeZone: string | null;
  usedAt: string | null;
  seller: PaymentDispute['seller'];
}

/**
 * Contestação no banco (D56): prazo, defesa e decisão. O repasse é do `PayoutService`; aqui fica o que a
 * equipe, o comprador e o parceiro acompanham.
 */
export class DisputeService {
  constructor(
    private readonly disputes: DisputeRepositoryPort,
    private readonly gateway: DisputeGatewayPort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** Lê a situação atual no Stripe, e não a do aviso, que pode chegar fora de ordem (§8.6). */
  async track(
    disputeId: string,
    sale: DisputedSale
  ): Promise<{ dispute: PaymentDispute; result: DisputeResult | null }> {
    const provider = await this.gateway.getDispute(disputeId);
    const at = this.nowIso();
    const facts = {
      inquiry: provider.inquiry,
      amountMinor: provider.amountMinor,
      responseDueAt: provider.responseDueAt,
      usedAt: sale.usedAt,
      updatedAt: at,
    };
    const dispute = await this.disputes.upsert(disputeId, (current) => {
      if (current) {
        if (current.status === 'closed') return null;
        // A consulta que virou contestação pede outra defesa: a primeira respondia só à consulta.
        const defenseLapsed = current.inquiry && !provider.inquiry && !provider.defenseSent;
        return {
          ...current,
          ...facts,
          seller: sale.seller ?? current.seller,
          ...(defenseLapsed ? { defense: null } : {}),
        };
      }
      return {
        id: disputeId,
        ...sale,
        title: sale.title.slice(0, 160),
        method: provider.method,
        reason: provider.reason,
        ...facts,
        status: 'open',
        openedAt: provider.openedAt,
        partnerReplyDueAt: partnerReplyDueAt(provider.openedAt, provider.responseDueAt),
        defense: null,
        accepted: null,
        bankDecision: null,
        outcome: null,
        closedAt: null,
        caseId: null,
        createdAt: at,
      };
    });
    if (!dispute) throw disputeNotFound();
    return { dispute, result: provider.result };
  }

  get(id: string): Promise<PaymentDispute | null> {
    return this.disputes.get(id);
  }

  attachCase(id: string, caseId: string): Promise<PaymentDispute> {
    return this.change(id, (current) => (current.caseId === caseId ? null : { caseId }));
  }

  /** Uma defesa por contestação. Se a resposta do Stripe se perdeu, repetir só registra o envio. */
  async sendDefense(
    id: string,
    staffUid: string,
    defense: DisputeDefense
  ): Promise<PaymentDispute> {
    const current = await this.existing(id);
    if (current.status !== 'open' || current.defense || current.accepted) throw disputeWrongStep();
    const provider = await this.gateway.getDispute(id);
    if (!provider.defenseSent) {
      const late = !provider.responseDueAt || provider.responseDueAt <= this.nowIso();
      if (!provider.needsResponse || late) throw disputeDefenseClosed();
      await this.gateway.sendDefense(id, defense);
    }
    return this.change(id, () => ({ defense: { sentBy: staffUid, sentAt: this.nowIso() } }));
  }

  /** Aceitar encerra a favor do comprador, sem volta; na consulta do banco não há o que aceitar. */
  async accept(id: string, staffUid: string): Promise<PaymentDispute> {
    const current = await this.existing(id);
    if (current.status !== 'open' || current.defense || current.inquiry) throw disputeWrongStep();
    const provider = await this.gateway.getDispute(id);
    if (!provider.result) {
      if (!provider.needsResponse) throw disputeWrongStep();
      await this.gateway.acceptDispute(id);
    }
    return this.change(id, (latest) =>
      latest.accepted ? null : { accepted: { by: staffUid, at: this.nowIso() } }
    );
  }

  /** O banco terminou. Sem prova de uso, o prazo do parceiro ainda corre (`deciding`). */
  recordBankDecision(id: string, result: DisputeResult): Promise<PaymentDispute> {
    return this.change(id, (current) =>
      current.bankDecision
        ? null
        : {
            bankDecision: { result, at: this.nowIso() },
            ...(result === 'lost' && !current.usedAt ? { status: 'deciding' as const } : {}),
          }
    );
  }

  /** Quem fica com o prejuízo, já aplicado ao repasse. Repetir não muda nada. */
  settle(id: string, outcome: DisputeOutcome): Promise<PaymentDispute> {
    return this.change(id, (current) =>
      current.status === 'closed' ? null : { status: 'closed', outcome, closedAt: this.nowIso() }
    );
  }

  /**
   * Antes de a equipe concluir: só depois da decisão do banco e, para o parceiro ficar sem o valor, depois
   * de ele responder ou de o prazo dele acabar.
   */
  async assertCanConclude(
    id: string,
    outcome: Exclude<DisputeOutcome, 'won'>,
    partnerReplied: boolean
  ): Promise<PaymentDispute> {
    const dispute = await this.existing(id);
    if (dispute.status !== 'deciding') throw disputeWrongStep();
    const waiting = !partnerReplied && dispute.partnerReplyDueAt > this.nowIso();
    if (outcome === 'lost_partner_pays' && waiting) throw disputeWaitsPartner();
    return dispute;
  }

  listOverdueReplies(limit: number): Promise<PaymentDispute[]> {
    return this.disputes.listOverdueReplies(this.nowIso(), limit);
  }

  async listOpenOfPayment(paymentIntentId: string): Promise<PaymentDispute[]> {
    const found = await this.disputes.listByPayment(paymentIntentId, DISPUTE_LIST_LIMIT);
    return found.filter((dispute) => dispute.status !== 'closed');
  }

  async listForBuyer(uid: string): Promise<BuyerDisputeView[]> {
    return (await this.disputes.listByBuyer(uid, DISPUTE_LIST_LIMIT)).map(toBuyerDisputeView);
  }

  async listForSeller(uid: string): Promise<SellerDisputeView[]> {
    return (await this.disputes.listBySeller(uid, DISPUTE_LIST_LIMIT)).map(toSellerDisputeView);
  }

  /** Exclusão de conta (§7.5): o registro do dinheiro fica, sem a pessoa. */
  async erasePerson(uid: string): Promise<void> {
    for (;;) {
      const rows = [
        ...(await this.disputes.listByBuyer(uid, DISPUTE_LIST_LIMIT)),
        ...(await this.disputes.listBySeller(uid, DISPUTE_LIST_LIMIT)),
      ];
      if (rows.length === 0) return;
      for (const { id } of rows) {
        await this.change(id, (current) => ({
          buyerUid: current.buyerUid === uid ? null : current.buyerUid,
          sellerUid: current.sellerUid === uid ? null : current.sellerUid,
        }));
      }
    }
  }

  private async existing(id: string): Promise<PaymentDispute> {
    const dispute = await this.disputes.get(id);
    if (!dispute) throw disputeNotFound();
    return dispute;
  }

  private async change(
    id: string,
    patch: (current: PaymentDispute) => Partial<PaymentDispute> | null
  ): Promise<PaymentDispute> {
    const updated = await this.disputes.upsert(id, (current) => {
      const next = current && patch(current);
      return next ? { ...current, ...next, updatedAt: this.nowIso() } : null;
    });
    if (!updated) throw disputeNotFound();
    return updated;
  }

  private nowIso(): string {
    return this.now().toISOString();
  }
}
