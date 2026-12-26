import { findContactsInText } from '../../../shared/kernel/contactInText';
import {
  isBelowAbsorbMinimum,
  type PlatformFeeConfig,
  type ServiceFeeMode,
} from '../../../shared/kernel/platformFees';
import { TicketingDomainError } from '../errors/ticketingDomainError';

/** Nome e descrição do lote sem contato nem chave Pix (D57): a conversa é pelo app. */
export function assertNoContactInLot(texts: Array<string | null | undefined>): void {
  if (texts.some((text) => text && findContactsInText(text).length > 0)) {
    throw new TicketingDomainError(
      'CONTACT_IN_TEXT',
      'Tire telefone, e-mail, links, @ e chave Pix do texto do lote.'
    );
  }
}

/** O parceiro só assume a taxa de serviço em preço a partir do mínimo (D57). Grátis não tem taxa. */
export function assertLotsCanAbsorb(
  mode: ServiceFeeMode,
  pricesMinor: number[],
  loadFees: () => PlatformFeeConfig
): void {
  if (mode !== 'absorb' || pricesMinor.every((price) => price === 0)) return;
  const fees = loadFees();
  if (pricesMinor.some((price) => isBelowAbsorbMinimum(price, mode, fees))) {
    throw new TicketingDomainError(
      'ABSORB_PRICE_TOO_LOW',
      'Preço baixo demais para você assumir a taxa de serviço.'
    );
  }
}
