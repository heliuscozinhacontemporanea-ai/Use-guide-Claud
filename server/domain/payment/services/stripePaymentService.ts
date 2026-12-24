import type {
  CreatePaymentIntentResult,
  PaymentGatewayPort,
  RefundPaymentResult,
  VerifiedWebhookEvent,
} from '../ports/paymentGatewayPort';
import type { PlanNumberPort } from '../ports/planNumberPort';
import type { TransactionRepositoryPort } from '../ports/transactionRepositoryPort';
import { paymentMethodsForService } from '../utils/payoutRules';
import type { PaymentAccountService } from './paymentAccountService';

/** Do dinheiro recebido em diante o pagamento só avança: um evento atrasado do Stripe não o volta. */
const SETTLED_RANK: Record<string, number> = {
  succeeded: 1,
  refund_requested: 2,
  refunded: 3,
  disputed: 3,
};

/** O que a plataforma registrou de um pagamento: a compra dele, quem pagou e quanto. */
export interface PaymentReference {
  referenceType: string;
  referenceId: string;
  status: string | null;
  payerUid: string | null;
  amountMinor: number | null;
}

export class StripePaymentService {
  constructor(
    private readonly paymentGateway: PaymentGatewayPort,
    private readonly transactionRepo: TransactionRepositoryPort,
    private readonly paymentAccounts: Pick<PaymentAccountService, 'assertReady'>,
    private readonly planNumbers: PlanNumberPort,
    private readonly now: () => Date = () => new Date()
  ) {}

  async createTicketOrderPaymentIntent(params: {
    orderId: string;
    /** Número da compra (§9.6). */
    orderReference: string;
    buyerId: string;
    sellerPartnerId: string;
    sellerAccountKey: string;
    eventListingId: string;
    occurrenceId: string;
    eventTitle: string;
    serviceStartsAt: string;
    totalMinor: number;
    platformFeeMinor: number;
    /** Fim da reserva; o Pix vence junto (D52). */
    payBy?: string;
    idempotencyKey: string;
  }): Promise<CreatePaymentIntentResult & { transactionId: string }> {
    return this.createPlatformChargeIntent({
      referenceType: 'ticket_order',
      referenceId: params.orderId,
      orderReference: params.orderReference,
      buyerId: params.buyerId,
      sellerPartnerId: params.sellerPartnerId,
      sellerAccountKey: params.sellerAccountKey,
      description: `Use Guide — ${params.eventTitle}`,
      serviceStartsAt: params.serviceStartsAt,
      totalMinor: params.totalMinor,
      platformFeeMinor: params.platformFeeMinor,
      payBy: params.payBy,
      idempotencyKey: params.idempotencyKey,
      extraMetadata: {
        orderId: params.orderId,
        ticketOrderId: params.orderId,
        eventListingId: params.eventListingId,
        occurrenceId: params.occurrenceId,
      },
    });
  }

  /** Venda de marketplace genérica (cobrança na plataforma, D1 e D14); o chamador define a referência. */
  async createMarketplacePaymentIntent(params: {
    referenceType: string;
    referenceId: string;
    orderReference: string;
    buyerId: string;
    sellerPartnerId: string;
    sellerAccountKey: string;
    description: string;
    serviceStartsAt: string;
    totalMinor: number;
    platformFeeMinor: number;
    /** Fim da reserva; o Pix vence junto (D52). */
    payBy?: string;
    idempotencyKey: string;
  }): Promise<CreatePaymentIntentResult & { transactionId: string }> {
    return this.createPlatformChargeIntent({ ...params, extraMetadata: {} });
  }

  /** Referência gravada na criação do pagamento (o objeto Dispute do Stripe não traz a metadata). */
  async getPaymentReference(paymentIntentId: string): Promise<PaymentReference | null> {
    const record = await this.transactionRepo.getTransaction(paymentIntentId);
    if (!record?.referenceType || !record.referenceId) return null;
    return {
      referenceType: record.referenceType,
      referenceId: record.referenceId,
      status: record.status,
      payerUid: record.userId,
      amountMinor: record.amountMinor ?? null,
    };
  }

  /**
   * Cobrança na plataforma, sem destino: o dinheiro fica no saldo do Use Guide e vai ao CNPJ pelo repasse,
   * 48 h depois do fim do serviço (separate charges and transfers, D14).
   */
  private async createPlatformChargeIntent(params: {
    referenceType: string;
    referenceId: string;
    orderReference: string;
    buyerId: string;
    sellerPartnerId: string;
    /** Conta Stripe do CNPJ do estabelecimento que vende (D14). */
    sellerAccountKey: string;
    description: string;
    serviceStartsAt: string;
    totalMinor: number;
    platformFeeMinor: number;
    /** Fim da reserva; o Pix vence junto (D52). */
    payBy?: string;
    idempotencyKey: string;
    extraMetadata: Record<string, string>;
  }): Promise<CreatePaymentIntentResult & { transactionId: string }> {
    const existingTx = await this.transactionRepo.getTransactionByIdempotencyKey(
      params.idempotencyKey
    );
    if (
      existingTx?.providerPaymentId &&
      existingTx.paymentDetail &&
      typeof existingTx.paymentDetail.clientSecret === 'string'
    ) {
      return {
        transactionId: existingTx.id,
        paymentIntentId: existingTx.providerPaymentId,
        clientSecret: existingTx.paymentDetail.clientSecret,
        status: (existingTx.status as CreatePaymentIntentResult['status']) || 'pending',
      };
    }

    // Antes de cobrar, a conta do CNPJ precisa estar habilitada (AGENTS.md §8.1).
    await this.paymentAccounts.assertReady(params.sellerAccountKey);

    const result = await this.paymentGateway.createPaymentIntent({
      orderReference: params.orderReference,
      amountMinor: params.totalMinor,
      currency: 'BRL',
      description: params.description,
      transferGroup: params.referenceId,
      paymentMethodTypes: paymentMethodsForService(
        params.serviceStartsAt,
        this.now(),
        params.payBy
      ),
      ...(params.payBy ? { pixExpiresAt: params.payBy } : {}),
      metadata: {
        referenceType: params.referenceType,
        referenceId: params.referenceId,
        ...params.extraMetadata,
        partnerId: params.sellerPartnerId,
        accountKey: params.sellerAccountKey,
      },
      idempotencyKey: params.idempotencyKey,
    });

    const txRecord = await this.transactionRepo.saveTransactionRecord({
      transactionId: result.paymentIntentId,
      idempotencyKey: params.idempotencyKey,
      userId: params.buyerId,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      providerPaymentId: result.paymentIntentId,
      accountKey: params.sellerAccountKey,
      amountMinor: params.totalMinor,
      platformFeeMinor: params.platformFeeMinor,
      paymentMethod: 'stripe_payment_element',
      status: result.status,
      paymentResult: {
        paymentIntentId: result.paymentIntentId,
        clientSecret: result.clientSecret,
        referenceId: params.referenceId,
        partnerId: params.sellerPartnerId,
      },
    });

    return {
      ...result,
      transactionId: txRecord.id,
    };
  }

  async createPlanPaymentIntent(params: {
    buyerId: string;
    /** Estabelecimento que recebe o plano (D11). */
    itemId: string;
    planId: string;
    planName: string;
    amountMinor: number;
    idempotencyKey: string;
  }): Promise<CreatePaymentIntentResult & { transactionId: string }> {
    const existingTx = await this.transactionRepo.getTransactionByIdempotencyKey(
      params.idempotencyKey
    );
    if (
      existingTx?.providerPaymentId &&
      existingTx.paymentDetail &&
      typeof existingTx.paymentDetail.clientSecret === 'string'
    ) {
      return {
        transactionId: existingTx.id,
        paymentIntentId: existingTx.providerPaymentId,
        clientSecret: existingTx.paymentDetail.clientSecret,
        status: (existingTx.status as CreatePaymentIntentResult['status']) || 'pending',
      };
    }

    const orderReference = await this.planNumbers.numberFor(params.itemId, params.idempotencyKey);
    const result = await this.paymentGateway.createPaymentIntent({
      orderReference,
      amountMinor: params.amountMinor,
      currency: 'BRL',
      description: `Use Guide — Plano ${params.planName}`,
      paymentMethodTypes: ['card', 'pix'],
      metadata: {
        referenceType: 'plan_payment',
        planId: params.planId,
        partnerId: params.buyerId,
        itemId: params.itemId,
      },
      idempotencyKey: params.idempotencyKey,
    });

    const txRecord = await this.transactionRepo.saveTransactionRecord({
      transactionId: result.paymentIntentId,
      idempotencyKey: params.idempotencyKey,
      userId: params.buyerId,
      referenceType: 'plan_payment',
      referenceId: params.planId,
      providerPaymentId: result.paymentIntentId,
      amountMinor: params.amountMinor,
      platformFeeMinor: 0,
      paymentMethod: 'stripe_payment_element',
      status: result.status,
      paymentResult: {
        paymentIntentId: result.paymentIntentId,
        clientSecret: result.clientSecret,
        planId: params.planId,
        itemId: params.itemId,
      },
    });

    return {
      ...result,
      transactionId: txRecord.id,
    };
  }

  async refundPayment(params: {
    paymentIntentId: string;
    amountMinor?: number;
    idempotencyKey: string;
    metadata?: Record<string, string>;
  }): Promise<RefundPaymentResult> {
    return this.paymentGateway.refundPayment({
      paymentIntentId: params.paymentIntentId,
      amountMinor: params.amountMinor,
      idempotencyKey: params.idempotencyKey,
      metadata: params.metadata,
    });
  }

  async retrievePaymentIntent(paymentIntentId: string) {
    return this.paymentGateway.retrievePaymentIntent(paymentIntentId);
  }

  /** Cobrança abandonada por quem comprava; `false` quando o dinheiro já saiu ou está em análise. */
  async cancelPayment(paymentIntentId: string): Promise<boolean> {
    const canceled = await this.paymentGateway.cancelPaymentIntent(paymentIntentId);
    if (canceled) await this.updateTransactionStatus(paymentIntentId, 'canceled');
    return canceled;
  }

  constructWebhookEvent(payload: string | Buffer, signature: string): VerifiedWebhookEvent {
    return this.paymentGateway.constructWebhookEvent(payload, signature);
  }

  async claimWebhookEvent(params: { eventId: string; eventType: string }) {
    return this.transactionRepo.claimWebhookEvent({ ...params, leaseMs: 5 * 60 * 1000 });
  }

  async completeWebhookEvent(eventId: string): Promise<void> {
    return this.transactionRepo.completeWebhookEvent(eventId);
  }

  async releaseWebhookEvent(eventId: string, errorMessage: string): Promise<void> {
    return this.transactionRepo.releaseWebhookEvent(eventId, errorMessage);
  }

  async updateTransactionStatus(
    paymentIntentId: string,
    status: string,
    statusDetail?: string
  ): Promise<boolean> {
    // O Stripe não garante a ordem: a recusa de uma tentativa pode chegar depois da aprovação da seguinte.
    // Referência: https://docs.stripe.com/webhooks#event-ordering
    const rank = SETTLED_RANK[status] ?? 0;
    return this.transactionRepo.updateTransactionStatus(
      paymentIntentId,
      status,
      (current) => rank >= (SETTLED_RANK[current] ?? 0),
      statusDetail
    );
  }

  /** Única volta permitida: contestação ganha devolve o pagamento a "recebido" (B136). */
  async reopenWonDispute(paymentIntentId: string): Promise<boolean> {
    return this.transactionRepo.updateTransactionStatus(
      paymentIntentId,
      'succeeded',
      (current) => current === 'disputed'
    );
  }
}
