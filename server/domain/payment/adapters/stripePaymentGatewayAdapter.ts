import type Stripe from 'stripe';
import { PLATFORM_TIME_ZONE, timeZoneOffsetMs } from '../../../shared/kernel/timeZones';
import { PaymentDomainError } from '../errors/paymentDomainError';
import type {
  ChargeAttempt,
  ChargeSettlement,
  ConfirmPaymentInput,
  CreatePaymentIntentInput,
  CreatePaymentIntentResult,
  PaymentGatewayPort,
  ProviderRefund,
  RefundPaymentInput,
  RefundPaymentResult,
  VerifiedWebhookEvent,
} from '../ports/paymentGatewayPort';
import { callStripe, lazyStripe } from './stripeClient';

/** O Stripe marca o dia à meia-noite UTC, ainda a véspera em Brasília: vale o começo desse dia aqui. */
function platformDayOf(unixSeconds: number): string {
  const ms = unixSeconds * 1000;
  return new Date(ms - timeZoneOffsetMs(PLATFORM_TIME_ZONE, ms)).toISOString();
}

export class StripePaymentGatewayAdapter implements PaymentGatewayPort {
  private readonly client: () => Stripe;

  constructor(secretKey?: string) {
    this.client = lazyStripe(secretKey);
  }

  private get stripe(): Stripe {
    return this.client();
  }

  async createPaymentIntent(input: CreatePaymentIntentInput): Promise<CreatePaymentIntentResult> {
    const params: Stripe.PaymentIntentCreateParams = {
      amount: input.amountMinor,
      currency: 'brl',
      automatic_payment_methods: {
        enabled: true,
      },
      description: input.orderReference
        ? `${input.description} · ${input.orderReference}`
        : input.description,
      ...(input.orderReference
        ? { payment_details: { order_reference: input.orderReference } }
        : {}),
      metadata: input.metadata,
      ...(input.transferGroup ? { transfer_group: input.transferGroup } : {}),
      // Mantém os métodos dinâmicos (AGENTS.md §8.3) e só tira o Pix quando ele não é aceito.
      ...(input.paymentMethodTypes.includes('pix')
        ? {}
        : { excluded_payment_method_types: ['pix'] }),
      ...(input.pixExpiresAt && input.paymentMethodTypes.includes('pix')
        ? {
            payment_method_options: {
              pix: { expires_at: Math.floor(new Date(input.pixExpiresAt).getTime() / 1000) },
            },
          }
        : {}),
    };

    const paymentIntent = await callStripe('paymentIntents.create', () =>
      this.stripe.paymentIntents.create(params, {
        idempotencyKey: input.idempotencyKey,
      })
    );

    if (!paymentIntent.client_secret) {
      throw new Error('Stripe não retornou client_secret.');
    }

    return {
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
      status: this.mapStatus(paymentIntent.status),
    };
  }

  async retrievePaymentIntent(paymentIntentId: string) {
    // O PaymentIntent só traz o ID do meio de pagamento; expandir evita uma segunda chamada.
    const paymentIntent = await callStripe('paymentIntents.retrieve', () =>
      this.stripe.paymentIntents.retrieve(paymentIntentId, {
        expand: ['payment_method'],
      })
    );
    const method = paymentIntent.payment_method;
    return {
      id: paymentIntent.id,
      status: paymentIntent.status,
      amountMinor: paymentIntent.amount,
      metadata: paymentIntent.metadata,
      paymentMethodType: method && typeof method !== 'string' ? method.type : null,
      declined:
        paymentIntent.status === 'requires_payment_method' &&
        paymentIntent.last_payment_error !== null,
      clientSecret: paymentIntent.client_secret,
    };
  }

  async readCardCountry(confirmationTokenId: string): Promise<string | null> {
    const token = await callStripe('confirmationTokens.retrieve', () =>
      this.stripe.confirmationTokens.retrieve(confirmationTokenId)
    );
    return token.payment_method_preview?.card?.country ?? null;
  }

  async changePaymentAmount(input: {
    paymentIntentId: string;
    amountMinor: number;
    idempotencyKey: string;
  }): Promise<void> {
    await callStripe('paymentIntents.update', () =>
      this.stripe.paymentIntents.update(
        input.paymentIntentId,
        { amount: input.amountMinor },
        { idempotencyKey: input.idempotencyKey }
      )
    );
  }

  async confirmPayment(input: ConfirmPaymentInput): Promise<ChargeAttempt> {
    const { method } = input;
    try {
      const paymentIntent = await callStripe('paymentIntents.confirm', () =>
        this.stripe.paymentIntents.confirm(
          input.paymentIntentId,
          {
            return_url: input.returnUrl,
            ...(method.type === 'pix'
              ? { payment_method_data: { type: 'pix' as const } }
              : { confirmation_token: method.confirmationTokenId }),
          },
          { idempotencyKey: input.idempotencyKey }
        )
      );
      return this.toAttempt(paymentIntent);
    } catch (error: unknown) {
      const { type, code, decline_code } = (error ?? {}) as Record<string, unknown>;
      // A recusa do banco chega como erro, e não como resposta.
      if (type !== 'StripeCardError') throw error;
      const reason = decline_code ?? code;
      return {
        status: 'declined',
        clientSecret: null,
        declineCode: typeof reason === 'string' ? reason : null,
      };
    }
  }

  private toAttempt(paymentIntent: Stripe.PaymentIntent): ChargeAttempt {
    switch (paymentIntent.status) {
      case 'succeeded':
        return { status: 'succeeded', clientSecret: null, declineCode: null };
      case 'processing':
        return { status: 'processing', clientSecret: null, declineCode: null };
      case 'canceled':
        return { status: 'canceled', clientSecret: null, declineCode: null };
      case 'requires_action':
        return {
          status: 'requires_action',
          clientSecret: paymentIntent.client_secret,
          declineCode: null,
        };
      default:
        return {
          status: 'declined',
          clientSecret: null,
          declineCode: paymentIntent.last_payment_error?.decline_code ?? null,
        };
    }
  }

  async cancelPaymentIntent(paymentIntentId: string): Promise<boolean> {
    try {
      await callStripe('paymentIntents.cancel', () =>
        this.stripe.paymentIntents.cancel(
          paymentIntentId,
          { cancellation_reason: 'requested_by_customer' },
          { idempotencyKey: `cancel_${paymentIntentId}` }
        )
      );
      return true;
    } catch (error: unknown) {
      // Paga, em análise ou já cancelada antes: o Stripe recusa igual, e só a situação atual diz qual.
      // Referência: https://docs.stripe.com/api/payment_intents/cancel
      if ((error as { code?: unknown } | null)?.code !== 'payment_intent_unexpected_state') {
        throw error;
      }
      return (await this.retrievePaymentIntent(paymentIntentId)).status === 'canceled';
    }
  }

  async refundPayment(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    const refund = await callStripe('refunds.create', () =>
      this.stripe.refunds.create(
        {
          payment_intent: input.paymentIntentId,
          ...(input.metadata ? { metadata: input.metadata } : {}),
          ...(input.amountMinor !== undefined
            ? {
                amount: input.amountMinor,
              }
            : {}),
        },
        {
          idempotencyKey: input.idempotencyKey,
        }
      )
    );

    return {
      providerRefundId: refund.id ?? null,
      status: this.mapRefundStatus(refund.status),
    };
  }

  async listRefunds(paymentIntentId: string): Promise<ProviderRefund[]> {
    const page = await callStripe('refunds.list', () =>
      this.stripe.refunds.list({ payment_intent: paymentIntentId, limit: 100 })
    );
    return page.data.map((refund) => ({
      id: refund.id,
      status: refund.status ?? 'pending',
      amountMinor: refund.amount,
      metadata: refund.metadata ?? {},
      failureReason: refund.failure_reason ?? null,
      returnedToBalance: Boolean(refund.failure_balance_transaction),
    }));
  }

  async getChargeSettlement(chargeId: string): Promise<ChargeSettlement> {
    const charge = await callStripe('charges.retrieve', () =>
      this.stripe.charges.retrieve(chargeId, { expand: ['balance_transaction'] })
    );
    const type = charge.payment_method_details?.type;
    // Vem vazia logo depois de um pagamento no cartão, até o Stripe terminar a captura.
    const settled = charge.balance_transaction;
    return {
      method: type === 'card' || type === 'pix' ? type : null,
      availableOn:
        settled && typeof settled !== 'string' ? platformDayOf(settled.available_on) : null,
    };
  }

  constructWebhookEvent(payload: string | Buffer, signature: string): VerifiedWebhookEvent {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new PaymentDomainError(
        'WEBHOOK_NOT_CONFIGURED',
        'STRIPE_WEBHOOK_SECRET não configurada.',
        503
      );
    }

    const event = this.verify(payload, signature, [
      webhookSecret,
      process.env.STRIPE_CONNECT_WEBHOOK_SECRET,
    ]);

    return {
      id: event.id,
      type: event.type,
      account: event.account,
      created: event.created,
      dataObject: (event.data?.object as unknown as Record<string, unknown>) || {},
    };
  }

  /**
   * O Stripe separa os avisos da plataforma e os das contas dos parceiros em dois endpoints, cada um com o
   * seu segredo. Os dois apontam para a mesma rota.
   * Referência: https://docs.stripe.com/connect/webhooks
   */
  private verify(
    payload: string | Buffer,
    signature: string,
    secrets: (string | undefined)[]
  ): Stripe.Event {
    let refusal: unknown;
    for (const secret of secrets) {
      if (!secret) continue;
      try {
        return this.stripe.webhooks.constructEvent(payload, signature, secret);
      } catch (error) {
        refusal ??= error;
      }
    }
    throw refusal;
  }

  private mapStatus(status: Stripe.PaymentIntent.Status) {
    switch (status) {
      case 'succeeded':
        return 'succeeded' as const;
      case 'processing':
        return 'processing' as const;
      case 'requires_payment_method':
      case 'requires_confirmation':
      case 'requires_action':
        return 'pending' as const;
      case 'canceled':
        return 'canceled' as const;
      default:
        return 'failed' as const;
    }
  }

  private mapRefundStatus(status: string | null) {
    switch (status) {
      case 'succeeded':
        return 'succeeded' as const;
      case 'pending':
        return 'pending' as const;
      default:
        return 'failed' as const;
    }
  }
}
