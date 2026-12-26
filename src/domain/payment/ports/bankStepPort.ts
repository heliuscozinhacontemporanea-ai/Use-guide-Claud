import type { BankStepResult } from '../types/purchasePayment';

export interface BankStepPort {
  /** Abre a etapa que o banco pede, por cima do app, e espera ela terminar. */
  open(clientSecret: string): Promise<BankStepResult>;
}
