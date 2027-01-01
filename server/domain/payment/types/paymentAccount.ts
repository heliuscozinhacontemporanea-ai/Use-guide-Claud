import type { ConnectedAccountStatus } from '../ports/marketplaceAccountPort';

/**
 * `paymentAccounts/{accountKey}`: conta Stripe Express de um CNPJ (D14). `accountKey` é o índice cego do
 * documento (HMAC), nunca o CNPJ.
 */
export interface PaymentAccountRecord {
  accountKey: string;
  ownerUid: string;
  stripeAccountId: string;
  status: ConnectedAccountStatus['status'];
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
  requirementsCurrentlyDue: string[];
  requirementsPastDue: string[];
  requirementsDeadline: string | null;
  bankAccountRefused: boolean;
  /** O que o banco devolveu e ainda não saiu de novo; fica até a conta bancária ser corrigida (D56). Interna. */
  failedDeposit?: FailedDeposit | null;
  /** Razão social, sem o CPF que alguns MEI trazem no nome. Pública: aparece para quem compra (D56). */
  legalName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FailedDeposit {
  /** Depósitos (`payout`) no Stripe: vários podem estar a caminho quando o banco recusa o primeiro. */
  payoutIds: string[];
  /** Soma de todos eles. */
  amountMinor: number;
  /** Código do Stripe, só para a equipe. */
  failureCode: string | null;
  failedAt: string;
}

/** O que o aviso do Stripe traz de um depósito devolvido. */
export interface FailedDepositNotice {
  payoutId: string;
  amountMinor: number;
  failureCode: string | null;
  failedAt: string;
}

/** O que falta enviar, no que muda o texto para o parceiro; tipos diferentes juntos são `details`. */
export type PaymentAccountDueKind =
  'person_document' | 'company_document' | 'bank_account' | 'details';

/** Conta que pode ter um aviso ou um caso a abrir ou fechar (D56). Só entre casos de uso do servidor. */
export interface PaymentAccountFollowUp {
  accountKey: string;
  ownerUid: string;
  legalName: string | null;
  /** Conta que já vende e tem prazo para enviar algo; `sendBy` é o último dia inteiro. */
  due: { kind: PaymentAccountDueKind; sendBy: string } | null;
  /** `corrected`: a conta bancária já foi trocada. */
  deposit: (FailedDeposit & { corrected: boolean }) | null;
}

/** De quem é a correção quando a conta não recebe o repasse (D57). */
export interface PayoutAccountCheck {
  ownerUid: string;
  legalName: string | null;
  /** `false`: nada falta ao parceiro; o Stripe está analisando a conta ou a desativou. */
  partnerFixes: boolean;
}

/** O que o parceiro vê de cada conta (sem IDs do Stripe). */
export interface PaymentAccountView {
  accountKey: string;
  status: ConnectedAccountStatus['status'];
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
  requirementsDueCount: number;
  requirementsDueKind: PaymentAccountDueKind | null;
  /** Último dia inteiro para enviar, antes de as vendas pararem. */
  requirementsSendBy: string | null;
  /** Valor do depósito que o banco devolveu, enquanto a conta bancária não é corrigida. */
  refusedDepositMinor: number | null;
  legalName: string | null;
  readyForSales: boolean;
}
