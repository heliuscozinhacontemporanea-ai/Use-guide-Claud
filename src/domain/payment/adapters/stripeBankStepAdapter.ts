import type { BankStepPort } from '../ports/bankStepPort';
import type { BankStepResult } from '../types/purchasePayment';
import { getStripe } from './stripeLoader';

const UNPAID = new Set(['requires_action', 'requires_payment_method']);

export class StripeBankStepAdapter implements BankStepPort {
  async open(clientSecret: string): Promise<BankStepResult> {
    const stripe = await getStripe();
    if (!stripe) return { state: 'failed', code: null };
    const { paymentIntent, error } = await stripe.handleNextAction({ clientSecret });
    if (error) return { state: 'failed', code: error.decline_code ?? error.code ?? null };
    if (!paymentIntent || UNPAID.has(paymentIntent.status)) return { state: 'left' };
    return { state: 'done', paymentIntentId: paymentIntent.id };
  }
}
