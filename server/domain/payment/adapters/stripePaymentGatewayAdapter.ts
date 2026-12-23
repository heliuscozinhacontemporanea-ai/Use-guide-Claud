import Stripe from 'stripe';
import type {
  CreatePaymentIntentInput,
  CreatePaymentIntentResult,
  PaymentGatewayPort,
  RefundPaymentInput,
  RefundPaymentResult,
  VerifiedWebhookEvent,
} from '../ports/paymentGatewayPort';

export class StripePaymentGatewayAdapter implements PaymentGatewayPort {
  private stripeClient: Stripe | null = null;
  private readonly explicitSecretKey?: string;

  constructor(secretKey?: string) {
    this.explicitSecretKey = secretKey;
  }

  private get stripe(): Stripe {
    if (!this.stripeClient) {
      const secretKey = this.explicitSecretKey || process.env.STRIPE_SECRET_KEY;
      if (!secretKey) {
        throw new Error('STRIPE_SECRET_KEY não configurada.');
      }
      this.stripeClient = new Stripe(secretKey);
    }
    return this.stripeClient;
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

    const paymentIntent = await this.stripe.paymentIntents.create(params, {
      idempotencyKey: input.idempotencyKey,
    });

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
    const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ['payment_method'],
    });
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
    };
  }

  async refundPayment(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    const refund = await this.stripe.refunds.create(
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
    );

    return {
      providerRefundId: refund.id ?? null,
      status: this.mapRefundStatus(refund.status),
    };
  }

  constructWebhookEvent(payload: string | Buffer, signature: string): VerifiedWebhookEvent {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET não configurada.');
    }

    const event = this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);

    return {
      id: event.id,
      type: event.type,
      account: event.account,
      created: event.created,
      dataObject: (event.data?.object as unknown as Record<string, unknown>) || {},
    };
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
