import type { Locale } from '../../../shared/kernel/locale';
import { emailDispatchService } from '../factory';
import type { EmailDispatchResult } from '../services/emailDispatchService';
import type { PurchaseEmailData, PurchaseEmailEntry } from '../types/emailTypes';
import { renderPurchaseEmail } from '../utils/purchaseEmail';

export interface PurchaseEmailContent {
  to: string;
  locale: Locale;
  data: PurchaseEmailData;
}

/** `load` lê a compra e o endereço na hora do envio; `null` quando o e-mail já não faz sentido. */
export function dispatchPurchaseEmailsUseCase(
  load: (entry: PurchaseEmailEntry) => Promise<PurchaseEmailContent | null>,
  now = new Date()
): Promise<EmailDispatchResult> {
  return emailDispatchService.dispatch(now, async (entry) => {
    const content = await load(entry);
    if (!content) return null;
    return {
      sender: 'purchases',
      to: content.to,
      ...renderPurchaseEmail(entry.kind, content.data, content.locale),
    };
  });
}
