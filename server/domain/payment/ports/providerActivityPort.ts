import type { ProviderPayment, ProviderRefundActivity } from '../types/paymentMonitor';
import type { VerifiedWebhookEvent } from './paymentGatewayPort';

export interface ActivityPeriod {
  from: Date;
  to: Date;
}

/** O que aconteceu no provedor num período, visto de lá: é com isto que o app se compara (D56). */
export interface ProviderActivityPort {
  listPayments(period: ActivityPeriod): Promise<ProviderPayment[]>;
  listRefunds(period: ActivityPeriod): Promise<ProviderRefundActivity[]>;
  /** Avisos dos tipos que o app trata, do mais antigo para o mais novo. Só os da plataforma. */
  listEvents(period: ActivityPeriod): Promise<VerifiedWebhookEvent[]>;
  /** `null`: o provedor não guarda mais este aviso. */
  getEvent(eventId: string): Promise<VerifiedWebhookEvent | null>;
  /** PaymentIntent como o aviso `payment_intent.succeeded` traz. */
  getPaymentObject(paymentIntentId: string): Promise<Record<string, unknown>>;
  /** Situação atual de uma cobrança e tudo o que já voltou dela. */
  getRefundedTotal(paymentIntentId: string): Promise<{
    paidMinor: number;
    refundedMinor: number;
    /** Devoluções concluídas que não saíram do app, da mais nova para a mais antiga. */
    outsideRefundIds: string[];
  }>;
}
