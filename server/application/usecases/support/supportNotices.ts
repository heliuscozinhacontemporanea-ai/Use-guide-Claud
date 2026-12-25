import type { SupportCase } from '../../../domain/casework';
import { createNotificationUseCase, type NewNotification } from '../../../domain/notifications';

/** Aviso não desfaz o que já foi gravado: a falha vai para o log e a ação continua valendo. */
async function notify(notification: NewNotification): Promise<void> {
  try {
    await createNotificationUseCase(notification);
  } catch (error) {
    console.error(
      { domain: 'casework', operation: 'notify' },
      `Aviso não gravado: ${notification.type}`,
      error instanceof Error ? error.name : 'unknown'
    );
  }
}

const caseLink = (supportCase: SupportCase) =>
  ({ screen: 'support_case', id: supportCase.id }) as const;

const place = ({ subject }: SupportCase) => ({
  ...(subject.timeZone ? { timeZone: subject.timeZone } : {}),
  ...(subject.city ? { city: subject.city } : {}),
});

/** A resposta está na conversa; o aviso só leva até ela. */
export async function notifyCaseReply(
  supportCase: SupportCase,
  recipientUid: string | null
): Promise<void> {
  if (!recipientUid) return;
  await notify({
    recipientUid,
    type: 'case_reply',
    params: { event: supportCase.subject.title },
    link: caseLink(supportCase),
  });
}

export async function notifyReturnRequested(supportCase: SupportCase): Promise<void> {
  const request = supportCase.returnRequest;
  if (!request) return;
  await notify({
    recipientUid: request.receiverUid,
    type: 'ticket_return_requested',
    params: { event: supportCase.subject.title, dueAt: request.dueAt, ...place(supportCase) },
    link: caseLink(supportCase),
  });
}

/** Devolvido: quem comprou recebe o ingresso de volta; quem perdeu o ingresso sabe por quê. */
export async function notifyReturnedByTeam(
  supportCase: SupportCase,
  input: { buyerUid: string; receiverUid: string }
): Promise<void> {
  const params = { event: supportCase.subject.title };
  await Promise.all([
    notify({
      recipientUid: input.buyerUid,
      type: 'ticket_returned',
      params,
      link: { screen: 'tickets' },
    }),
    notify({
      recipientUid: input.receiverUid,
      type: 'ticket_returned_by_team',
      params,
      link: caseLink(supportCase),
    }),
  ]);
}

export async function notifyAppFailureRefund(
  supportCase: SupportCase,
  input: { buyerUid: string; sellerUid: string | null; amountMinor: number }
): Promise<void> {
  const params = { event: supportCase.subject.title, amountMinor: input.amountMinor };
  await Promise.all([
    notify({
      recipientUid: input.buyerUid,
      type: 'purchase_refunded_app_failure',
      params,
      link: { screen: 'purchases' },
      dedupeKey: `app_failure_buyer_${supportCase.subject.id}`,
    }),
    input.sellerUid
      ? notify({
          recipientUid: input.sellerUid,
          type: 'sale_refunded_app_failure',
          params,
          link: { screen: 'partner' },
          dedupeKey: `app_failure_seller_${supportCase.subject.id}`,
        })
      : undefined,
  ]);
}

/** O valor já tinha voltado fora do app, e a equipe encerrou a compra (D56). */
export async function notifyOutsideRefundCancellation(
  supportCase: SupportCase,
  input: { buyerUid: string; sellerUid: string | null; amountMinor: number }
): Promise<void> {
  const params = { event: supportCase.subject.title, amountMinor: input.amountMinor };
  await Promise.all([
    notify({
      recipientUid: input.buyerUid,
      type: 'purchase_canceled_by_team',
      params,
      link: { screen: 'purchases' },
      dedupeKey: `outside_refund_buyer_${supportCase.subject.id}`,
    }),
    input.sellerUid
      ? notify({
          recipientUid: input.sellerUid,
          type: 'sale_canceled_by_team',
          params,
          link: { screen: 'partner' },
          dedupeKey: `outside_refund_seller_${supportCase.subject.id}`,
        })
      : undefined,
  ]);
}
