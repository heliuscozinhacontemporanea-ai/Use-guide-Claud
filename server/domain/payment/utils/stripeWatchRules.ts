import type { VerifiedWebhookEvent } from '../ports/paymentGatewayPort';
import type { WebhookEventRecord } from '../ports/webhookEventLogPort';
import type { StripeWatchProblem, UnsettledStripeEvent } from '../types/paymentMonitor';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** A entrega normal leva segundos; antes disto, um aviso ainda não chegou não quer dizer nada. */
export const DELIVERY_GRACE_MS = 3 * MINUTE_MS;
/** Uma publicação do app derruba uma entrega ou outra: o alerta espera ver que não foi só isso. */
export const ALERT_AFTER_MS = 10 * MINUTE_MS;
/** Avisos à espera de nova tentativa: além disto, o problema é geral e a busca para de avançar. */
export const STRIPE_WATCH_UNSETTLED_MAX = 100;
/** Primeira busca: só o que acabou de acontecer. */
export const FIRST_LOOKBACK_MS = 60 * MINUTE_MS;
/** O próprio Stripe desiste de entregar depois de 3 dias; dali em diante vale a conferência do dia. */
export const GIVE_UP_AFTER_MS = 3 * DAY_MS;

export const createdAtOf = (event: VerifiedWebhookEvent): string =>
  new Date(event.created * 1000).toISOString();

export function toUnsettledStripeEvent(
  event: VerifiedWebhookEvent,
  received: boolean
): UnsettledStripeEvent {
  return { id: event.id, type: event.type, createdAt: createdAtOf(event), received };
}

export function needsHandling(record: WebhookEventRecord | undefined, nowMs: number): boolean {
  if (!record) return true;
  if (record.status === 'processed') return false;
  return record.status !== 'processing' || (record.leaseExpiresAt ?? 0) <= nowMs;
}

export interface WatchFindings {
  nowMs: number;
  lastReceivedAt: string | null;
  /** Primeiro aviso não entregue desde a última entrega, como a rodada anterior deixou. */
  silentSince: string | null;
  /** Criação dos avisos que só a busca encontrou nesta rodada. */
  undelivered: string[];
  /** O que o app tentou e não conseguiu tratar. */
  unsettled: UnsettledStripeEvent[];
}

const oldestOf = (dates: string[]): string | null => [...dates].sort()[0] ?? null;

/**
 * Situação de agora (D56). Silêncio sem venda não é problema: só conta o aviso que existe no Stripe e não
 * chegou. Uma entrega depois dele mostra que o Stripe voltou a avisar.
 */
export function evaluateStripeWatch(findings: WatchFindings): {
  silentSince: string | null;
  alert: { problem: StripeWatchProblem; since: string } | null;
} {
  const { nowMs, lastReceivedAt, undelivered, unsettled } = findings;
  const isOld = (iso: string) => nowMs - Date.parse(iso) >= ALERT_AFTER_MS;
  const silentSince = oldestOf(
    [...(findings.silentSince ? [findings.silentSince] : []), ...undelivered].filter(
      (iso) => !lastReceivedAt || lastReceivedAt < iso
    )
  );
  const failingSince = oldestOf(unsettled.map(({ createdAt }) => createdAt).filter(isOld));
  if (failingSince) return { silentSince, alert: { problem: 'failing', since: failingSince } };
  return {
    silentSince,
    alert: silentSince && isOld(silentSince) ? { problem: 'silent', since: silentSince } : null,
  };
}
