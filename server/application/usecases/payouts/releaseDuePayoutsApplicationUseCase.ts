import { releaseDuePayoutsUseCase } from '../../../domain/payment';
import { followStuckPayouts } from './stuckPayoutCases';

export type ReleaseDuePayoutsResult = Omit<
  Awaited<ReturnType<typeof releaseDuePayoutsUseCase>>,
  'stuck'
> & { stuck: number };

/** Job de hora em hora: libera os repasses e acompanha os que o Stripe recusa há mais de 24 h (D57). */
export async function releaseDuePayoutsApplicationUseCase(): Promise<ReleaseDuePayoutsResult> {
  const { stuck, ...summary } = await releaseDuePayoutsUseCase();
  // O dinheiro já saiu: sem o caso gravado, a próxima rodada abre, porque a recusa continua na venda.
  await followStuckPayouts(stuck, summary.complete).catch((error: unknown) => {
    console.error({ domain: 'payment', operation: 'payout.stuck' }, 'Caso não gravado', {
      name: error instanceof Error ? error.name : 'unknown',
    });
  });
  return { ...summary, stuck: stuck.length };
}
