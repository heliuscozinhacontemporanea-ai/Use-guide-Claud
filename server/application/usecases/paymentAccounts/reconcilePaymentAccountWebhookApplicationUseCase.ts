import { openDepositCaseUseCase } from '../../../domain/casework';
import {
  type FailedDepositNotice,
  recordFailedDepositUseCase,
  syncPaymentAccountFromWebhookUseCase,
  type VerifiedWebhookEvent,
} from '../../../domain/payment';
import { getUserProfileUseCase } from '../../../domain/users';
import { DEFAULT_LOCALE } from '../../../shared/kernel/locale';
import { followUpPaymentAccount } from './followUpPaymentAccount';
import { notifyDepositRefused } from './paymentAccountNotices';

/** Avisos das contas dos parceiros. Chegam pelo destino de "Contas conectadas", com a conta em `account`. */
const ACCOUNT_CHANGED: ReadonlySet<string> = new Set([
  'account.updated',
  'account.external_account.updated',
]);

/** Um depósito que saiu não falha por valor: o negativo é o Stripe cobrando a conta, e não o parceiro. */
function failedDepositOf(event: VerifiedWebhookEvent): FailedDepositNotice | null {
  const { id, amount, failure_code: failureCode } = event.dataObject;
  if (!id || typeof amount !== 'number' || amount <= 0) return null;
  return {
    payoutId: String(id),
    amountMinor: amount,
    failureCode: typeof failureCode === 'string' ? failureCode : null,
    failedAt: new Date(event.created * 1000).toISOString(),
  };
}

/**
 * O banco devolveu um depósito (D56): o Stripe não tenta de novo até a conta bancária ser corrigida. O parceiro
 * é avisado, e o Financeiro acompanha. `account.updated` e o job do dia encerram quando ela é corrigida.
 */
async function recordRefusedDeposit(event: VerifiedWebhookEvent): Promise<void> {
  const refused = event.account ? failedDepositOf(event) : null;
  if (!event.account || !refused) return;
  const account = await recordFailedDepositUseCase(event.account, refused);
  if (!account?.deposit) return;
  const profile = await getUserProfileUseCase(account.ownerUid);
  await openDepositCaseUseCase({
    subject: {
      type: 'payment_account',
      id: account.accountKey,
      code: '',
      title: account.legalName ?? '',
      startsAt: null,
      timeZone: null,
      city: null,
    },
    ownerUid: account.ownerUid,
    locale: profile?.preferredLocale ?? DEFAULT_LOCALE,
    amountMinor: refused.amountMinor,
    totalMinor: account.deposit.amountMinor,
    reason: refused.failureCode,
  });
  await notifyDepositRefused(account, refused);
}

/** `true`: o aviso era de uma conta de recebimento, mesmo que ela não seja deste ambiente. */
export async function reconcilePaymentAccountWebhookApplicationUseCase(
  event: VerifiedWebhookEvent
): Promise<boolean> {
  if (event.type === 'payout.failed') {
    await recordRefusedDeposit(event);
    return true;
  }
  if (!ACCOUNT_CHANGED.has(event.type)) return false;
  const stripeAccountId =
    event.account ?? (event.type === 'account.updated' ? String(event.dataObject.id ?? '') : '');
  const account = stripeAccountId
    ? await syncPaymentAccountFromWebhookUseCase(stripeAccountId)
    : null;
  if (account) await followUpPaymentAccount(account);
  return true;
}
