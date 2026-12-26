import type Stripe from 'stripe';
import type { VerifiedWebhookEvent } from '../ports/paymentGatewayPort';
import type { ActivityPeriod, ProviderActivityPort } from '../ports/providerActivityPort';
import type { ProviderFee, ProviderPayment, ProviderRefundActivity } from '../types/paymentMonitor';
import { callStripe, lazyStripe } from './stripeClient';

const PAGE = 100;
/** Teto de uma lista: muito acima de uma semana de vendas, para um erro não virar leitura sem fim. */
const MOST = 5000;

/**
 * O que o app trata no webhook e a lista de avisos da plataforma traz; os das contas dos parceiros só chegam
 * pela entrega. `refund.created` fica de fora: não faz parte da assinatura mínima (AGENTS.md §8.6).
 * Referência: https://docs.stripe.com/api/events/list
 */
const WATCHED_EVENTS = [
  'payment_intent.succeeded',
  'payment_intent.payment_failed',
  'charge.refunded',
  'refund.updated',
  'refund.failed',
  'charge.dispute.created',
  'charge.dispute.updated',
  'charge.dispute.closed',
  'invoice.paid',
  'invoice.payment_failed',
  'customer.subscription.updated',
  'customer.subscription.deleted',
];

/** Marcas que o app põe em toda devolução que pede; a feita no painel do Stripe vem sem nenhuma. */
const isOutside = (metadata: Stripe.Metadata | null): boolean =>
  !metadata?.referenceType && !metadata?.refundId;

const seconds = (date: Date): number => Math.floor(date.getTime() / 1000);
const created = ({ from, to }: ActivityPeriod) => ({ gte: seconds(from), lt: seconds(to) });
const idOf = (value: string | { id: string } | null | undefined): string =>
  typeof value === 'string' ? value : (value?.id ?? '');

function toEvent(event: Stripe.Event): VerifiedWebhookEvent {
  return {
    id: event.id,
    type: event.type,
    account: event.account,
    created: event.created,
    dataObject: event.data.object as unknown as Record<string, unknown>,
  };
}

function toRefund(refund: Stripe.Refund): ProviderRefundActivity[] {
  const charge = refund.charge;
  const paymentIntentId = idOf(refund.payment_intent);
  if (!charge || typeof charge === 'string' || !paymentIntentId) return [];
  return [
    {
      refundId: refund.id,
      createdAt: new Date(refund.created * 1000).toISOString(),
      paymentIntentId,
      status: refund.status ?? 'pending',
      metadata: refund.metadata ?? {},
      paymentMetadata: charge.metadata ?? {},
      amountMinor: refund.amount,
      paidMinor: charge.amount,
      refundedMinor: charge.amount_refunded,
    },
  ];
}

/**
 * No modo de teste, o Stripe não soma o adicional do cartão de fora do Brasil: essa forma só é comparada em
 * produção.
 */
function toFee(charge: Stripe.Charge): ProviderFee | null {
  const settled = charge.balance_transaction;
  const details = charge.payment_method_details;
  if (!settled || typeof settled === 'string' || !details) return null;
  const money = { amountMinor: charge.amount, chargedMinor: settled.fee };
  if (details.type === 'pix') return { variant: 'pix', ...money };
  if (details.type !== 'card') return null;
  const country = details.card?.country;
  if (!country || country === 'BR') return { variant: 'card', ...money };
  return charge.livemode ? { variant: 'foreign_card', ...money } : null;
}

export class StripeActivityAdapter implements ProviderActivityPort {
  private readonly client: () => Stripe;

  constructor(secretKey?: string) {
    this.client = lazyStripe(secretKey);
  }

  async listPayments(period: ActivityPeriod): Promise<ProviderPayment[]> {
    const charges = await callStripe('charges.list', () =>
      this.client()
        .charges.list({
          created: created(period),
          limit: PAGE,
          expand: ['data.balance_transaction'],
        })
        .autoPagingToArray({ limit: MOST })
    );
    return charges.flatMap((charge) => {
      const paymentIntentId = idOf(charge.payment_intent);
      if (!charge.paid || charge.status !== 'succeeded' || !paymentIntentId) return [];
      return [
        {
          paymentIntentId,
          paidAt: new Date(charge.created * 1000).toISOString(),
          metadata: charge.metadata ?? {},
          returned: charge.refunded,
          fee: toFee(charge),
        },
      ];
    });
  }

  async listRefunds(period: ActivityPeriod): Promise<ProviderRefundActivity[]> {
    const refunds = await callStripe('refunds.list', () =>
      this.client()
        .refunds.list({ created: created(period), limit: PAGE, expand: ['data.charge'] })
        .autoPagingToArray({ limit: MOST })
    );
    return refunds.flatMap(toRefund);
  }

  async listEvents(period: ActivityPeriod): Promise<VerifiedWebhookEvent[]> {
    const events = await callStripe('events.list', () =>
      this.client()
        .events.list({ created: created(period), limit: PAGE, types: WATCHED_EVENTS })
        .autoPagingToArray({ limit: MOST })
    );
    // O Stripe devolve do mais novo para o mais antigo; o app trata na ordem em que aconteceram.
    return events.map(toEvent).reverse();
  }

  async getEvent(eventId: string): Promise<VerifiedWebhookEvent | null> {
    try {
      return toEvent(
        await callStripe('events.retrieve', () => this.client().events.retrieve(eventId))
      );
    } catch (error) {
      if ((error as { code?: unknown } | null)?.code === 'resource_missing') return null;
      throw error;
    }
  }

  async getPaymentObject(paymentIntentId: string): Promise<Record<string, unknown>> {
    const intent = await callStripe('paymentIntents.retrieve', () =>
      this.client().paymentIntents.retrieve(paymentIntentId)
    );
    return intent as unknown as Record<string, unknown>;
  }

  async getRefundedTotal(paymentIntentId: string) {
    const [charges, refunds] = await Promise.all([
      callStripe('charges.list', () =>
        this.client().charges.list({ payment_intent: paymentIntentId, limit: PAGE })
      ),
      callStripe('refunds.list', () =>
        this.client().refunds.list({ payment_intent: paymentIntentId, limit: PAGE })
      ),
    ]);
    const paid = charges.data.find((charge) => charge.paid);
    return {
      paidMinor: paid?.amount ?? 0,
      refundedMinor: paid?.amount_refunded ?? 0,
      outsideRefundIds: refunds.data
        .filter((refund) => refund.status === 'succeeded' && isOutside(refund.metadata))
        .map((refund) => refund.id),
    };
  }
}
