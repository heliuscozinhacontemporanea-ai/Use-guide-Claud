export type PaymentMethod = 'card' | 'pix';

export type PaymentStatus =
  'pending' | 'processing' | 'succeeded' | 'failed' | 'canceled' | 'refunded' | 'disputed';

export type PaymentReference =
  | {
      type: 'ticket_order';
      id: string;
    }
  | {
      type: 'plan_payment';
      id: string;
    };

export interface PaymentTransaction {
  id: string;
  /** Quem vendeu o quê (ex: 'ticket_order', 'booking'); o payment não interpreta o valor. */
  referenceType: string;
  referenceId: string;
  provider: 'stripe';
  providerPaymentId: string;
  /** Índice cego do CNPJ que recebe o repasse (D14). */
  accountKey?: string;
  amountMinor: number;
  platformFeeMinor: number;
  currency: 'BRL';
  status: PaymentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaymentIntentInput {
  /** Número da compra (§9.6): vai na descrição e na referência do pedido no Stripe, nunca na metadata. */
  orderReference?: string;
  amountMinor: number;
  currency: 'BRL';
  description: string;
  /** Liga a cobrança às transferências do repasse (separate charges and transfers, D14). */
  transferGroup?: string;
  /** Métodos aceitos; sem Pix quando o serviço passa de 80 dias (D14). */
  paymentMethodTypes: PaymentMethod[];
  /** Fim da reserva: o Pix vence junto com ela, e não nas 4 h padrão do Stripe (D52). */
  pixExpiresAt?: string;
  metadata: Record<string, string>;
  idempotencyKey: string;
}

export interface CreatePaymentIntentResult {
  paymentIntentId: string;
  clientSecret: string;
  status: PaymentStatus;
}

export interface RefundPaymentInput {
  paymentIntentId: string;
  amountMinor?: number;
  idempotencyKey: string;
  metadata?: Record<string, string>;
}

export interface RefundPaymentResult {
  providerRefundId: string | null;
  status: 'pending' | 'succeeded' | 'failed';
}

/** Reembolso como está no provedor agora. */
export interface ProviderRefund {
  id: string;
  /** Situação do provedor, sem tradução (`succeeded`, `pending`, `failed`...). */
  status: string;
  amountMinor: number;
  metadata: Record<string, string>;
  failureReason: string | null;
  /** Falhou e o dinheiro já voltou ao saldo da plataforma. */
  returnedToBalance: boolean;
}

/** O que o Stripe diz do dinheiro de uma cobrança paga. */
export interface ChargeSettlement {
  method: PaymentMethod | null;
  /** Dia em que o valor fica disponível; `null` enquanto o Stripe não o calculou. */
  availableOn: string | null;
}

export interface VerifiedWebhookEvent {
  id: string;
  type: string;
  account?: string;
  created: number;
  dataObject: Record<string, unknown>;
}

export interface PaymentGatewayPort {
  createPaymentIntent(input: CreatePaymentIntentInput): Promise<CreatePaymentIntentResult>;
  refundPayment(input: RefundPaymentInput): Promise<RefundPaymentResult>;
  listRefunds(paymentIntentId: string): Promise<ProviderRefund[]>;
  retrievePaymentIntent(paymentIntentId: string): Promise<{
    id: string;
    status: string;
    amountMinor: number;
    metadata: Record<string, string>;
    /** Meio usado no pagamento, quando já houver ("card", "pix"...). */
    paymentMethodType: string | null;
    /** A última tentativa foi recusada e o pagamento espera outra. */
    declined: boolean;
  }>;
  getChargeSettlement(chargeId: string): Promise<ChargeSettlement>;
  /** Desiste da cobrança. Devolve `false` quando ela já foi paga ou está em análise no banco. */
  cancelPaymentIntent(paymentIntentId: string): Promise<boolean>;
  constructWebhookEvent(payload: string | Buffer, signature: string): VerifiedWebhookEvent;
}
