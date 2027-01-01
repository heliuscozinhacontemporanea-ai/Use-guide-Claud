import type Stripe from 'stripe';
import { PayoutTransferRefusedError } from '../errors/payoutTransferRefusedError';
import type { CreatePayoutTransferInput, PayoutTransferPort } from '../ports/payoutTransferPort';
import { callStripe, lazyStripe } from './stripeClient';

const REASON_BY_CODE: Record<string, PayoutTransferRefusedError['reason']> = {
  insufficient_capabilities_for_transfer: 'account',
  balance_insufficient: 'balance',
};

/** Só 400 e 404 garantem que nada foi criado: um 409 diz que outro pedido com a mesma chave está em curso. */
export function refusedTransferOf(error: unknown): PayoutTransferRefusedError | null {
  const { type, statusCode, code } = (error ?? {}) as Record<string, unknown>;
  if (type !== 'StripeInvalidRequestError' || (statusCode !== 400 && statusCode !== 404)) {
    return null;
  }
  const known = typeof code === 'string' ? code : 'invalid_request';
  return new PayoutTransferRefusedError(REASON_BY_CODE[known] ?? 'other', known);
}

export class StripePayoutTransferAdapter implements PayoutTransferPort {
  private readonly client = lazyStripe();

  private get stripe(): Stripe {
    return this.client();
  }

  async createTransfer(input: CreatePayoutTransferInput): Promise<{ transferId: string }> {
    // `source_transaction` faz a transferência esperar o dinheiro da cobrança ficar disponível.
    // Referência: https://docs.stripe.com/connect/separate-charges-and-transfers#transfer-availability
    const transfer = await callStripe('transfers.create', () =>
      this.stripe.transfers.create(
        {
          amount: input.amountMinor,
          currency: 'brl',
          destination: input.destinationAccountId,
          source_transaction: input.sourceChargeId,
          transfer_group: input.transferGroup,
          metadata: input.metadata,
        },
        { idempotencyKey: input.idempotencyKey }
      )
    ).catch((error: unknown) => {
      throw refusedTransferOf(error) ?? error;
    });
    return { transferId: transfer.id };
  }
}
