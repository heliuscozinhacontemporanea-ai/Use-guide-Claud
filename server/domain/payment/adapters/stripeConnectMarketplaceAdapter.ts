import type Stripe from 'stripe';
import type {
  ConnectedAccountStatus,
  CreateConnectedAccountInput,
  MarketplaceAccountPort,
} from '../ports/marketplaceAccountPort';
import { publicLegalName } from '../utils/publicLegalName';
import {
  canReceivePayouts,
  deriveAccountStatus,
  isBankAccountRefused,
} from './stripeAccountStatus';
import { callStripe, lazyStripe } from './stripeClient';

export class StripeConnectMarketplaceAdapter implements MarketplaceAccountPort {
  private readonly client: () => Stripe;

  constructor(secretKey?: string) {
    this.client = lazyStripe(secretKey);
  }

  private get stripe(): Stripe {
    return this.client();
  }

  async createConnectedAccount(input: CreateConnectedAccountInput): Promise<{ accountId: string }> {
    const account = await callStripe('accounts.create', () =>
      this.stripe.accounts.create(
        {
          country: 'BR',
          business_type: 'company',
          company: { tax_id: input.companyTaxId },
          ...(input.email ? { email: input.email } : {}),
          controller: {
            fees: {
              payer: 'application',
            },
            losses: {
              payments: 'application',
            },
            stripe_dashboard: {
              type: 'express',
            },
          },
          capabilities: {
            card_payments: {
              requested: true,
            },
            transfers: {
              requested: true,
            },
          },
          metadata: {
            accountKey: input.accountKey,
            ownerUid: input.ownerUid,
          },
        },
        { idempotencyKey: `acct_${input.accountKey}` }
      )
    );

    return {
      accountId: account.id,
    };
  }

  async createAccountSession(accountId: string): Promise<{ clientSecret: string }> {
    const session = await callStripe('accountSessions.create', () =>
      this.stripe.accountSessions.create({
        account: accountId,
        components: {
          account_onboarding: {
            enabled: true,
          },
          account_management: {
            enabled: true,
          },
          payments: {
            enabled: true,
          },
          payouts: {
            enabled: true,
          },
          balances: {
            enabled: true,
          },
        },
      })
    );

    return {
      clientSecret: session.client_secret,
    };
  }

  async getAccountStatus(accountId: string): Promise<ConnectedAccountStatus> {
    const account = await callStripe('accounts.retrieve', () =>
      this.stripe.accounts.retrieve(accountId)
    );
    if ('deleted' in account && account.deleted) {
      return {
        accountId,
        chargesEnabled: false,
        payoutsEnabled: false,
        detailsSubmitted: false,
        requirementsCurrentlyDue: [],
        requirementsPastDue: [],
        requirementsDeadline: null,
        bankAccountRefused: false,
        legalName: null,
        status: 'disabled',
      };
    }

    return {
      accountId: account.id,
      chargesEnabled: Boolean(account.charges_enabled),
      payoutsEnabled: canReceivePayouts(account),
      detailsSubmitted: Boolean(account.details_submitted),
      requirementsCurrentlyDue: account.requirements?.currently_due ?? [],
      requirementsPastDue: account.requirements?.past_due ?? [],
      requirementsDeadline: account.requirements?.current_deadline
        ? new Date(account.requirements.current_deadline * 1000).toISOString()
        : null,
      bankAccountRefused: isBankAccountRefused(account.external_accounts?.data),
      legalName: publicLegalName(account.company?.name),
      status: deriveAccountStatus(account),
    };
  }
}
