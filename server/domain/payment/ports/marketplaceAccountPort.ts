export interface CreateConnectedAccountInput {
  accountKey: string;
  ownerUid: string;
  email: string;
  /** CNPJ do estabelecimento verificado: o Stripe confere no cadastro que a conta é dessa empresa. */
  companyTaxId: string;
  country: 'BR';
}

export interface ConnectedAccountStatus {
  accountId: string;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
  requirementsCurrentlyDue: string[];
  requirementsPastDue: string[];
  /** Até quando enviar o que falta, antes de a conta parar de vender ou receber. */
  requirementsDeadline: string | null;
  /** O último depósito falhou, e o Stripe parou de usar a conta bancária até ela ser corrigida. */
  bankAccountRefused: boolean;
  /** Razão social conferida pelo Stripe no cadastro; `null` enquanto não foi informada. */
  legalName: string | null;
  status: 'pending' | 'restricted' | 'enabled' | 'disabled';
}

export interface MarketplaceAccountPort {
  createConnectedAccount(input: CreateConnectedAccountInput): Promise<{
    accountId: string;
  }>;
  createAccountSession(accountId: string): Promise<{
    clientSecret: string;
  }>;
  getAccountStatus(accountId: string): Promise<ConnectedAccountStatus>;
}
