import {
  listNewPaymentActivityUseCase,
  type PaymentCheckDay,
  recordPaymentCheckUseCase,
} from '../../../domain/payment';
import { checkOutsideRefund } from './checkOutsideRefund';
import { checkProviderFees } from './checkProviderFees';
import { checkProviderPayment } from './checkProviderPayment';

const AT_ONCE = 10;
const SALES: ReadonlySet<string> = new Set(['ticket_order', 'booking']);

/** Um movimento com erro não para os outros; a próxima conferência recomeça do mais antigo que falhou. */
async function checkAll<Item, Result>(
  items: Item[],
  at: (item: Item) => string,
  check: (item: Item) => Promise<Result>
): Promise<{ results: Result[]; failedAt: string[] }> {
  const results: Result[] = [];
  const failedAt: string[] = [];
  for (let start = 0; start < items.length; start += AT_ONCE) {
    const batch = items.slice(start, start + AT_ONCE);
    const settled = await Promise.allSettled(batch.map(check));
    settled.forEach((outcome, index) => {
      const item = batch[index];
      if (outcome.status === 'fulfilled') results.push(outcome.value);
      else if (item !== undefined) {
        failedAt.push(at(item));
        console.error({ domain: 'payment', operation: 'paymentCheck' }, 'movimento não conferido', {
          at: at(item),
          error: outcome.reason instanceof Error ? outcome.reason.message : 'unknown',
        });
      }
    });
  }
  return { results, failedAt };
}

/**
 * Conferência diária entre o Stripe e o app (D56): confirma o que está pago lá e não aqui, e abre caso para
 * o que envolve dinheiro a devolver ou uma tarifa diferente da configurada (D57).
 */
export async function runPaymentCheckApplicationUseCase(): Promise<
  PaymentCheckDay & { failed: number }
> {
  const activity = await listNewPaymentActivityUseCase();
  const payments = await checkAll(
    activity.payments,
    (payment) => payment.paidAt,
    checkProviderPayment
  );
  // Depois dos pagamentos: a devolução de uma compra que só agora foi confirmada também precisa de caso.
  const refunds = await checkAll(
    activity.outsideRefunds,
    (refund) => refund.createdAt,
    checkOutsideRefund
  );
  // Só as vendas: o plano é cobrado por outro produto do Stripe, com tarifa própria.
  const feeCases = await checkProviderFees(
    activity.payments.filter(({ metadata }) => SALES.has(metadata.referenceType ?? ''))
  ).catch((error) => {
    console.error({ domain: 'payment', operation: 'paymentCheck' }, 'tarifas não conferidas', {
      error: error instanceof Error ? error.message : 'unknown',
    });
    return 0;
  });
  const [oldestFailure] = [...payments.failedAt, ...refunds.failedAt].sort();
  const day = await recordPaymentCheckUseCase({
    coveredUntil: oldestFailure ?? activity.coveredUntil,
    payments: payments.results.filter((result) => result !== null).length,
    corrected: payments.results.filter((result) => result === 'corrected').length,
    casesOpened:
      payments.results.filter((result) => result === 'case_opened').length +
      refunds.results.filter(Boolean).length +
      feeCases,
  });
  return { ...day, failed: payments.failedAt.length + refunds.failedAt.length };
}
