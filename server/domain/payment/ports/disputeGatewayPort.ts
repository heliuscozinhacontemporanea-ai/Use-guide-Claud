import type { DisputeMethod, DisputeResult } from '../types/paymentDispute';

/** A contestação como está no provedor agora. */
export interface ProviderDispute {
  id: string;
  method: DisputeMethod;
  amountMinor: number;
  reason: string;
  inquiry: boolean;
  openedAt: string;
  /** `null` quando o banco não aceita defesa. */
  responseDueAt: string | null;
  /** O banco espera a nossa resposta. */
  needsResponse: boolean;
  /** Uma defesa já foi enviada; o banco costuma aceitar uma só. */
  defenseSent: boolean;
  /** Decisão final, quando já houver. */
  result: DisputeResult | null;
}

/** Prova que vai ao banco, em texto e sem dado pessoal (AGENTS.md §7.9). */
export interface DisputeDefense {
  service: string;
  serviceDate: string;
  /** Registro da entrada ou do uso; ausente quando não há. */
  usage?: string;
  cancellationPolicy: string;
  summary: string;
}

export interface DisputeGatewayPort {
  getDispute(disputeId: string): Promise<ProviderDispute>;
  sendDefense(disputeId: string, defense: DisputeDefense): Promise<ProviderDispute>;
  /** Desiste da defesa: o banco encerra a favor do comprador. Não dá para voltar atrás. */
  acceptDispute(disputeId: string): Promise<ProviderDispute>;
}
