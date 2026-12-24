import type Stripe from 'stripe';
import type {
  DisputeDefense,
  DisputeGatewayPort,
  ProviderDispute,
} from '../ports/disputeGatewayPort';
import { callStripe, lazyStripe } from './stripeClient';

// O meio de pagamento está na cobrança; a contestação de Pix nem sempre traz o próprio detalhe.
const EXPAND = ['charge'];
const NEEDS_RESPONSE: ReadonlySet<string> = new Set(['needs_response', 'warning_needs_response']);
const WON: ReadonlySet<string> = new Set(['won', 'warning_closed']);
const LOST: ReadonlySet<string> = new Set(['lost', 'prevented']);

const isoOf = (epochSeconds: number) => new Date(epochSeconds * 1000).toISOString();

/** Referência: https://docs.stripe.com/api/disputes/object */
export function toProviderDispute(dispute: Stripe.Dispute): ProviderDispute {
  const { charge, evidence_details: details, payment_method_details: method } = dispute;
  const chargeMethod = typeof charge === 'string' ? null : charge.payment_method_details?.type;
  const status: string = dispute.status;
  return {
    id: dispute.id,
    method: (chargeMethod ?? method?.type) === 'pix' ? 'pix' : 'card',
    amountMinor: dispute.amount,
    reason: dispute.reason,
    inquiry: status.startsWith('warning_'),
    openedAt: isoOf(dispute.created),
    // 0 ou vazio: o banco não aceita resposta.
    responseDueAt: details?.due_by ? isoOf(details.due_by) : null,
    needsResponse: NEEDS_RESPONSE.has(status),
    defenseSent: (details?.submission_count ?? 0) > 0,
    result: WON.has(status) ? 'won' : LOST.has(status) ? 'lost' : null,
  };
}

export class StripeDisputeGatewayAdapter implements DisputeGatewayPort {
  private readonly client: () => Stripe;

  constructor(secretKey?: string) {
    this.client = lazyStripe(secretKey);
  }

  async getDispute(disputeId: string): Promise<ProviderDispute> {
    return toProviderDispute(
      await callStripe('disputes.retrieve', () =>
        this.client().disputes.retrieve(disputeId, { expand: EXPAND })
      )
    );
  }

  async sendDefense(disputeId: string, defense: DisputeDefense): Promise<ProviderDispute> {
    return toProviderDispute(
      await callStripe('disputes.update', () =>
        this.client().disputes.update(
          disputeId,
          {
            evidence: {
              product_description: defense.service,
              service_date: defense.serviceDate,
              ...(defense.usage ? { access_activity_log: defense.usage } : {}),
              cancellation_policy_disclosure: defense.cancellationPolicy,
              refund_policy_disclosure: defense.cancellationPolicy,
              uncategorized_text: defense.summary,
            },
            submit: true,
            expand: EXPAND,
          },
          { idempotencyKey: `dispute_defense_${disputeId}` }
        )
      )
    );
  }

  async acceptDispute(disputeId: string): Promise<ProviderDispute> {
    return toProviderDispute(
      await callStripe('disputes.close', () =>
        this.client().disputes.close(
          disputeId,
          { expand: EXPAND },
          { idempotencyKey: `dispute_accept_${disputeId}` }
        )
      )
    );
  }
}
