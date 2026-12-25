import {
  dispatchPurchaseEmailsUseCase,
  type PurchaseEmailContent,
  type PurchaseEmailEntry,
} from '../../../domain/notifications';
import { getRefundRecoveryUseCase, refundRecoveryId } from '../../../domain/payment';
import { getEmailRecipientUseCase } from '../../../domain/users';
import { loadPurchaseForEmail, type PurchaseForEmail } from './purchaseEmailData';

const ACTIVE = new Set<PurchaseForEmail['status']>([
  'paid',
  'partially_refunded',
  'confirmed',
  'completed',
]);

/** Se o e-mail ainda diz a verdade: a compra pode ter mudado enquanto ele esperava na fila. */
async function stillTrue(entry: PurchaseEmailEntry, purchase: PurchaseForEmail): Promise<boolean> {
  if (entry.kind === 'purchase_canceled') return true;
  if (entry.kind !== 'refund_refused') return ACTIVE.has(purchase.status);
  const source =
    entry.purchase.type === 'booking'
      ? ({ kind: 'booking', id: entry.purchase.id } as const)
      : ({ kind: 'ticket', id: entry.refundId ?? '' } as const);
  const recovery = await getRefundRecoveryUseCase(refundRecoveryId(source));
  return recovery?.status === 'awaiting_key';
}

async function loadContent(entry: PurchaseEmailEntry): Promise<PurchaseEmailContent | null> {
  const recipient = await getEmailRecipientUseCase(entry.recipientUid);
  if (!recipient) return null;
  const purchase = await loadPurchaseForEmail(entry);
  if (!purchase || purchase.buyerUid !== entry.recipientUid) return null;
  if (!(await stillTrue(entry, purchase))) return null;
  // Sem idioma escolhido nas Configurações, vale o da tela em que a pessoa comprou (AGENTS.md §12.5).
  const locale = recipient.preferredLocale ?? purchase.locale;
  return { to: recipient.email, locale, data: purchase.dataFor(locale) };
}

/** Envia os e-mails da compra que estão na fila (D56): comprovante, cancelamento, nova data e recusa. */
export function dispatchPurchaseEmailsApplicationUseCase(now = new Date()) {
  return dispatchPurchaseEmailsUseCase(loadContent, now);
}
