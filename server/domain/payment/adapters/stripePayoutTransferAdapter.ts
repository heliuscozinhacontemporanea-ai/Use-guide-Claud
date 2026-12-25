import type Stripe from 'stripe';
import type { CreatePayoutTransferInput, PayoutTransferPort } from '../ports/payoutTransferPort';
import { callStripe, lazyStripe } from './stripeClient';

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
    );
    return { transferId: transfer.id };
  }
}
