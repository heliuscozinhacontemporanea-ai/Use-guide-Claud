import type { TFunction } from 'i18next';
import type { StatusTone } from '../../../../ui/components/StatusText';
import type { PartnerPaymentAccount } from '../../types/payment';

export type AccountStatusKey = 'ready' | 'pending' | 'restricted' | 'disabled' | 'notStarted';

const TONE: Record<AccountStatusKey, StatusTone> = {
  ready: 'success',
  pending: 'warn',
  restricted: 'info',
  disabled: 'danger',
  notStarted: 'muted',
};

export function accountStatusKey(entry: PartnerPaymentAccount): AccountStatusKey {
  if (!entry.account) return 'notStarted';
  if (entry.account.readyForSales) return 'ready';
  if (entry.account.status === 'disabled') return 'disabled';
  if (entry.account.status === 'restricted') return 'restricted';
  return 'pending';
}

export function accountStatusTone(key: AccountStatusKey): StatusTone {
  return TONE[key];
}

/** A linha da conta: o que pede ação vem antes de "Pronta para receber" (D56). */
export function accountSituation(
  entry: PartnerPaymentAccount,
  t: TFunction
): { tone: StatusTone; text: string } {
  const status = accountStatusKey(entry);
  const { account } = entry;
  if (account && account.refusedDepositMinor !== null) {
    return { tone: 'danger', text: t('paymentAccounts.depositRefused') };
  }
  const count = account?.requirementsDueCount ?? 0;
  if (status === 'ready' && account?.requirementsDueKind) {
    const { requirementsDueKind: kind } = account;
    const missing = kind === 'person_document' || kind === 'company_document' ? 'document' : kind;
    return { tone: 'warn', text: t(`paymentAccounts.missing.${missing}`, { count }) };
  }
  return {
    tone: TONE[status],
    text:
      status === 'pending' && count > 0
        ? t('paymentAccounts.requirements', { count })
        : t(`paymentAccounts.status.${status}`),
  };
}

/** Erros da API chegam pelo `code` (AGENTS.md §12.5); o texto vem das traduções. */
export function accountErrorKey(error: unknown): string {
  const code = error instanceof Error ? error.message : '';
  const known = ['NOT_FOUND', 'FORBIDDEN', 'VALIDATION_ERROR'];
  return `paymentAccounts.errors.${known.includes(code) ? code : 'PAYMENT_ACCOUNT_UNAVAILABLE'}`;
}
