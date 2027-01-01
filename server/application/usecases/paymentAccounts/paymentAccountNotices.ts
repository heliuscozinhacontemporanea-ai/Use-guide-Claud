import { createNotificationUseCase, type NewNotification } from '../../../domain/notifications';
import type {
  FailedDepositNotice,
  PaymentAccountDueKind,
  PaymentAccountFollowUp,
} from '../../../domain/payment';
import { businessDayStartMs } from '../../../shared/kernel/businessDay';
import { PLATFORM_TIME_ZONE, zonedDayKey } from '../../../shared/kernel/timeZones';

const DAY_MS = 86_400_000;
const REMINDER_DAYS = 3;

const DUE_TYPE = {
  person_document: 'account_due_document',
  company_document: 'account_due_document',
  bank_account: 'account_due_bank',
  details: 'account_due_details',
} as const satisfies Record<PaymentAccountDueKind, NewNotification['type']>;

/** Aviso não desfaz o que já foi gravado: a falha vai para o log. */
async function notifyOwner(
  account: PaymentAccountFollowUp,
  notification: Pick<NewNotification, 'type' | 'params' | 'dedupeKey'>
): Promise<void> {
  await createNotificationUseCase({
    ...notification,
    recipientUid: account.ownerUid,
    link: { screen: 'partner_account', id: account.accountKey },
  }).catch((error: unknown) => {
    console.error(
      { domain: 'payment', operation: 'paymentAccount.notify' },
      `Aviso não gravado: ${notification.type}`,
      error instanceof Error ? error.name : 'unknown'
    );
  });
}

/** Na hora, 3 dias antes do último dia e na véspera; quem recebe a pendência em cima da hora ganha um só. */
function stepOf(sendBy: string, now: Date): 'now' | 'soon' | 'eve' {
  const days = Math.round(
    (businessDayStartMs(sendBy) - businessDayStartMs(now.toISOString())) / DAY_MS
  );
  if (days <= 1) return 'eve';
  return days <= REMINDER_DAYS ? 'soon' : 'now';
}

export async function notifyAccountDue(
  account: PaymentAccountFollowUp,
  now: Date = new Date()
): Promise<void> {
  if (!account.due) return;
  const { kind, sendBy } = account.due;
  const day = zonedDayKey(sendBy, PLATFORM_TIME_ZONE);
  await notifyOwner(account, {
    type: DUE_TYPE[kind],
    params: { sendBy, business: account.legalName ?? '' },
    dedupeKey: `account_due_${account.accountKey}_${day}_${stepOf(sendBy, now)}`,
  });
}

export const notifyDepositRefused = (
  account: PaymentAccountFollowUp,
  deposit: FailedDepositNotice
) =>
  notifyOwner(account, {
    type: 'deposit_refused',
    params: { amountMinor: deposit.amountMinor },
    dedupeKey: `deposit_refused_${deposit.payoutId}`,
  });
