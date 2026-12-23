import type { ProviderSubscriptionStatus } from './billingGatewayPort';

/** Coleção interna `planSubscriptions/{itemId}` (só backend): uma assinatura por estabelecimento (D11). */
export interface PlanSubscriptionRecord {
  itemId: string;
  /** Número desta contratação (§9.6); as renovações ficam nele. */
  code: string;
  partnerId: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string | null;
  planId: string;
  status: ProviderSubscriptionStatus;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  /** Período escolhido para a próxima renovação (D13); `null` sem troca agendada. */
  pendingPlanId: string | null;
  pendingChangeAt: string | null;
  updatedAt: string;
}

export interface PlanSubscriptionRepositoryPort {
  get(itemId: string): Promise<PlanSubscriptionRecord | null>;
  save(record: PlanSubscriptionRecord): Promise<void>;
  listByPartner(partnerId: string): Promise<PlanSubscriptionRecord[]>;
}
