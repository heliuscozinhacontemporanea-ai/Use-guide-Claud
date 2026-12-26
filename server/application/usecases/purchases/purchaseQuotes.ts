import { PaymentDomainError, paymentMethodsForService } from '../../../domain/payment';
import {
  type PaymentQuote,
  type PlatformFeeConfig,
  paymentQuotesOf,
  platformFeeConfigOrNull,
} from '../../../shared/kernel/platformFees';

/** Quanto a compra custa no Pix e no cartão emitido no Brasil. `pix` nulo: não dá para pagar assim. */
export interface PurchaseQuotes {
  pix: PaymentQuote | null;
  card: PaymentQuote;
}

/** O que ainda falta pagar, sem a taxa de transação. */
export interface PayableAmount {
  baseMinor: number;
  serviceStartsAt: string;
  /** Fim da reserva. */
  payBy?: string;
}

/** Sem as taxas configuradas, o pagamento para em vez de cobrar um valor errado (AGENTS.md §2.2.5). */
export function loadPurchaseFees(): PlatformFeeConfig {
  const fees = platformFeeConfigOrNull();
  if (fees) return fees;
  console.error({ domain: 'payment', operation: 'purchase.fees' }, 'taxas não configuradas');
  throw new PaymentDomainError(
    'SERVICE_UNAVAILABLE',
    'O pagamento está indisponível agora. Tente de novo em alguns minutos.',
    503
  );
}

export function purchaseQuotesOf(payable: PayableAmount): PurchaseQuotes {
  const quotes = paymentQuotesOf(payable.baseMinor, loadPurchaseFees().transaction);
  const methods = paymentMethodsForService(payable.serviceStartsAt, new Date(), payable.payBy);
  return { pix: methods.includes('pix') ? quotes.pix : null, card: quotes.card };
}
