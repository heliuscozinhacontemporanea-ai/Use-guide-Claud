import type Stripe from 'stripe';
import type { ConnectedAccountStatus } from '../ports/marketplaceAccountPort';

type AccountState = Pick<
  Stripe.Account,
  'charges_enabled' | 'payouts_enabled' | 'details_submitted'
> & {
  requirements?: Pick<Stripe.Account.Requirements, 'disabled_reason' | 'currently_due'> | null;
};

/**
 * Conta nova já nasce com `disabled_reason` ("requirements.past_due"), porque ainda faltam dados: isso é
 * cadastro incompleto, e não conta desativada. Só `rejected.*` e `platform_paused` são bloqueio.
 * Referência: https://docs.stripe.com/api/accounts/object#account_object-requirements-disabled_reason
 */
export function deriveAccountStatus(account: AccountState): ConnectedAccountStatus['status'] {
  if (account.charges_enabled && account.payouts_enabled) return 'enabled';
  const reason = account.requirements?.disabled_reason ?? '';
  if (reason.startsWith('rejected') || reason === 'platform_paused') return 'disabled';
  if (!account.details_submitted || account.requirements?.currently_due?.length) return 'pending';
  return 'restricted';
}

/**
 * O Stripe marca `errored` na conta bancária que recusou um depósito e não tenta de novo até ela ser trocada
 * ou corrigida.
 * Referência: https://docs.stripe.com/api/external_account_bank_accounts/object
 */
export function isBankAccountRefused(accounts: Stripe.ExternalAccount[] | undefined): boolean {
  return (accounts ?? []).some(
    (account) =>
      account.object === 'bank_account' &&
      account.status === 'errored' &&
      account.default_for_currency !== false
  );
}
