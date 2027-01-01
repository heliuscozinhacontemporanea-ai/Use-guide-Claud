import type { PaymentMethod } from '../ports/paymentGatewayPort';

/**
 * `payoutEntries/{id}`: repasse de uma venda à conta do CNPJ (D14). O dinheiro fica no saldo da plataforma
 * até `releaseAt` (fim do serviço + 48 h) e só então vira transferência. Classe interna (financeiro).
 */
export type PayoutEntryStatus = 'pending' | 'on_hold' | 'released' | 'canceled';

/**
 * Contestação no Stripe e reclamação do comprador (D16) podem reter a mesma venda ao mesmo tempo.
 * `service_proof`: a venda espera a prova de que o serviço aconteceu (D20); quem a define é a camada
 * application, o payment só a respeita. `refund`: um reembolso desta venda ainda não chegou ao comprador, e
 * o repasse sairia sem o desconto (D56).
 */
export type PayoutHoldReason = 'dispute' | 'claim' | 'service_proof' | 'refund';

export interface PayoutRefundApplied {
  amountMinor: number;
  /** Parte do reembolso que eram as taxas do comprador (ficam fora do valor do proprietário). */
  buyerFeesMinor: number;
  at: string;
}

/**
 * Por que o envio foi recusado (D57): `account`, a conta do parceiro não pode receber; `balance`, falta saldo
 * na plataforma; `other`, outra resposta do provedor; `unknown`, sem resposta dele.
 */
export type PayoutRefusalReason = 'account' | 'balance' | 'other' | 'unknown';

export interface PayoutRefusal {
  /** Primeira recusa desde a última vez que o repasse pôde sair. */
  since: string;
  reason: PayoutRefusalReason;
  /** Código do provedor, só para a equipe. */
  code: string;
}

/** Repasse recusado há mais de 24 h. Só entre casos de uso do servidor. */
export interface StuckPayout {
  accountKey: string;
  /** Número da venda (AGENTS.md §9.6). */
  code: string;
  amountMinor: number;
  refusal: PayoutRefusal;
}

export interface PayoutEntry {
  id: string;
  /** Quem vendeu o quê ('ticket_order', 'booking'); o payment não interpreta o valor. */
  referenceType: string;
  referenceId: string;
  /** Número da compra (AGENTS.md §9.6), para o extrato do parceiro. */
  code: string;
  /** Nome do evento ou da oferta na compra, para o extrato do parceiro (classe pública). */
  title?: string;
  accountKey: string;
  paymentIntentId: string;
  chargeId: string;
  grossMinor: number;
  /** Taxas de serviço e de transação pagas pelo comprador (D57). */
  buyerFeesMinor: number;
  /** Taxa de serviço que o proprietário assumiu; zero quando é o comprador que paga. */
  platformFeeMinor: number;
  partnerAmountMinor: number;
  serviceStartsAt: string;
  serviceEndsAt: string;
  /** Fuso do estabelecimento, para o dia do serviço no extrato. */
  timeZone: string | null;
  /** Ingressos ou pessoas. */
  units: number;
  /** Meio usado na compra e dia em que o Stripe libera o dinheiro dela; `null` enquanto ele não informa. */
  method: PaymentMethod | null;
  availableOn: string | null;
  releaseAt: string;
  status: PayoutEntryStatus;
  /** Retenções ativas; `on_hold` enquanto houver alguma, `pending` quando a última sai. */
  holdReasons?: PayoutHoldReason[];
  /** Reembolsos já descontados, por chave do reembolso: repetir o mesmo não desconta de novo. */
  refunds: Record<string, PayoutRefundApplied>;
  transferId?: string;
  /** Enquanto o envio é recusado; sai quando o repasse sai ou a venda é retida. */
  transferRefusal?: PayoutRefusal;
  /** Recusas já respondidas pelo provedor: a próxima transferência é um pedido novo. */
  transfersRefused?: number;
  /** Pago por Pix, fora do Stripe, com o código do comprovante (D57). */
  pixPayment?: { paidAt: string; transactionCode: string };
  /** Parte do repasse usada para quitar dívidas vencidas do CNPJ (D14). */
  offsetMinor?: number;
  releasedAt?: string;
  canceledReason?: 'fully_refunded' | 'dispute_lost';
  createdAt: string;
  updatedAt: string;
}

/** Linha do extrato do parceiro: por allowlist, sem IDs do Stripe (AGENTS.md §7.9 regra 4). */
export interface PayoutEntryView {
  id: string;
  referenceType: string;
  referenceId: string;
  code: string;
  title: string | null;
  accountKey: string;
  grossMinor: number;
  /** Taxas pagas pelo comprador que ainda não voltaram para ele; não saem do valor do proprietário. */
  buyerFeesMinor: number;
  refundedMinor: number;
  /** Taxa da plataforma sobre o que o proprietário fica (D14). */
  platformFeeMinor: number;
  partnerAmountMinor: number;
  offsetMinor: number;
  status: PayoutEntryStatus;
  holdReasons: PayoutHoldReason[];
  serviceStartsAt: string;
  serviceEndsAt: string;
  timeZone: string | null;
  units: number;
  method: PaymentMethod | null;
  releaseAt: string;
  releasedAt: string | null;
  pixPayment: { paidAt: string; transactionCode: string } | null;
  /** Dia em que o dinheiro fica com o parceiro: o que vier depois entre o repasse e o prazo do Stripe. */
  expectedAt: string;
  /** Já saiu da plataforma e o Stripe já o liberou. */
  arrived: boolean;
  canceledReason: PayoutEntry['canceledReason'] | null;
  createdAt: string;
}
