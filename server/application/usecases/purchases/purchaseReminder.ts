import {
  cancelReminderPushUseCase,
  type NotificationParams,
  scheduleReminderPushUseCase,
} from '../../../domain/notifications';

const MINUTE_MS = 60_000;
/** O aviso sai 5 minutos antes de a vaga voltar à venda (D56). */
const REMIND_BEFORE_MS = 5 * MINUTE_MS;
// A tela de pagar consulta a cada 10 s: com esta folga, uma consulta sempre cai antes da hora do aviso.
const ON_SCREEN_FROM_MS = REMIND_BEFORE_MS + 20_000;
const ON_SCREEN_UNTIL_MS = REMIND_BEFORE_MS - MINUTE_MS;

export interface WaitingPurchase {
  type: 'ticket_order' | 'booking';
  id: string;
}

const reminderId = ({ type, id }: WaitingPurchase) => `purchase_waiting_${type}_${id}`;

function logFailure(operation: string, purchase: WaitingPurchase, error: unknown): void {
  console.error({ domain: 'notifications', operation: `purchaseReminder.${operation}` }, 'falhou', {
    purchaseId: purchase.id,
    name: error instanceof Error ? error.name : 'UnknownError',
  });
}

/** Marca o aviso único da compra que espera pagamento. A falha não pode impedir a pessoa de pagar. */
export async function schedulePurchaseReminder(
  purchase: WaitingPurchase & {
    buyerId: string;
    expiresAt: string | null | undefined;
    title: string;
    tickets?: number;
    timeZone?: string | null;
    city?: string | null;
  },
  now = new Date()
): Promise<void> {
  const { type, id, expiresAt } = purchase;
  if (!expiresAt) return;
  const at = new Date(new Date(expiresAt).getTime() - REMIND_BEFORE_MS);
  if (at.getTime() <= now.getTime()) return;
  const params: NotificationParams = {
    payBy: expiresAt,
    ...(purchase.timeZone ? { timeZone: purchase.timeZone } : {}),
    ...(purchase.city ? { city: purchase.city } : {}),
  };
  const isTicket = type === 'ticket_order';
  await scheduleReminderPushUseCase(
    {
      id: reminderId(purchase),
      recipientUid: purchase.buyerId,
      type: isTicket ? 'purchase_waiting_tickets' : 'purchase_waiting_booking',
      params: isTicket
        ? { ...params, event: purchase.title, count: purchase.tickets ?? 1 }
        : { ...params, offer: purchase.title },
      link: { screen: 'purchases', id: `${type}:${id}` },
    },
    at
  ).catch((error: unknown) => logFailure('schedule', purchase, error));
}

/** Quem está com a tela de pagar aberta na hora do aviso não precisa dele. */
export async function skipReminderOnScreen(
  purchase: WaitingPurchase,
  expiresAt: string | null,
  now = new Date()
): Promise<void> {
  if (!expiresAt) return;
  const left = new Date(expiresAt).getTime() - now.getTime();
  if (left > ON_SCREEN_FROM_MS || left < ON_SCREEN_UNTIL_MS) return;
  await cancelReminderPushUseCase(reminderId(purchase)).catch((error: unknown) =>
    logFailure('cancel', purchase, error)
  );
}
