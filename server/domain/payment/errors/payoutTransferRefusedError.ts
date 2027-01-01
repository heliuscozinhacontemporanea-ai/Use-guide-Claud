import type { PayoutRefusalReason } from '../types/payoutEntry';
import { PaymentDomainError } from './paymentDomainError';

/** O provedor respondeu que não faz a transferência: nada foi criado, e a próxima pode ser um pedido novo. */
export class PayoutTransferRefusedError extends PaymentDomainError {
  constructor(
    public readonly reason: Exclude<PayoutRefusalReason, 'unknown'>,
    code: string
  ) {
    super(code, 'Repasse recusado pelo provedor de pagamento.', 422);
    this.name = 'PayoutTransferRefusedError';
  }
}
