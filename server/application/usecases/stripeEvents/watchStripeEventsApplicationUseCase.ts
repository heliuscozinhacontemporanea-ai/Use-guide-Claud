import {
  findMissedStripeEventsUseCase,
  finishStripeWatchRoundUseCase,
  STRIPE_WATCH_UNSETTLED_MAX,
} from '../../../domain/payment';
import { processStripeEventApplicationUseCase } from './processStripeEventApplicationUseCase';
import { openStripeWatchCase, settleStripeWatchCase } from './stripeWatchCase';

/** A Function que chama espera 50 s; o que não couber fica para a rodada seguinte, 5 minutos depois. */
const TIME_BUDGET_MS = 35_000;

export interface StripeWatchRound {
  found: number;
  settled: number;
  failed: number;
  alert: 'silent' | 'failing' | null;
}

/**
 * Vigia dos avisos do Stripe (D56), a cada 5 minutos: busca no Stripe os avisos que o app não registrou ou
 * não conseguiu tratar, trata cada um como o webhook trataria e abre um caso se o problema durar.
 */
export async function watchStripeEventsApplicationUseCase(
  now: () => number = Date.now
): Promise<StripeWatchRound> {
  const deadline = now() + TIME_BUDGET_MS;
  const found = await findMissedStripeEventsUseCase();
  const settled: string[] = [];
  const failed: string[] = [];
  // Em ordem e um de cada vez: um reembolso depende da compra que veio antes dele.
  for (const { event } of found.events) {
    if (now() > deadline || failed.length >= STRIPE_WATCH_UNSETTLED_MAX) break;
    const result = await processStripeEventApplicationUseCase(event, 'search').catch(
      () => 'failed' as const
    );
    (result === 'processed' || result === 'already_processed' ? settled : failed).push(event.id);
  }
  const { before, alert } = await finishStripeWatchRoundUseCase({ found, settled, failed });
  if (alert) await openStripeWatchCase(alert);
  else if (before) await settleStripeWatchCase();
  return {
    found: found.events.length,
    settled: settled.length,
    failed: failed.length,
    alert: alert?.problem ?? null,
  };
}
