import type { PaymentMethod } from '../ports/paymentGatewayPort';
import type { PayoutEntry, PayoutHoldReason } from '../types/payoutEntry';

const HOUR_MS = 60 * 60 * 1000;

/** Janela de reclamação depois do fim do serviço, antes do repasse (D14). */
export const PAYOUT_CLAIM_WINDOW_HOURS = 48;

/** Pix só quando o serviço acontece até 80 dias depois da compra: o reembolso de Pix vale até 90 dias (D14). */
export const PIX_MAX_DAYS_BEFORE_SERVICE = 80;

/** Prazo do admin para decidir a reclamação; sem decisão, o repasse é liberado (D14). */
export const CLAIM_DECISION_DAYS = 5;

export function computeClaimDeadline(openedAt: Date): string {
  return new Date(openedAt.getTime() + CLAIM_DECISION_DAYS * 24 * HOUR_MS).toISOString();
}

export function computeReleaseAt(serviceEndsAt: string): string {
  return new Date(
    new Date(serviceEndsAt).getTime() + PAYOUT_CLAIM_WINDOW_HOURS * HOUR_MS
  ).toISOString();
}

/**
 * Quando o dinheiro da venda chega ao parceiro: a transferência sai depois do serviço, mas só vale quando o
 * Stripe libera a cobrança de origem (`source_transaction`). Vale a data que vier depois.
 */
export function payoutExpectedAt(
  entry: Pick<PayoutEntry, 'releaseAt' | 'releasedAt' | 'availableOn' | 'pixPayment'>
): string {
  if (entry.pixPayment) return entry.pixPayment.paidAt;
  const leaves = entry.releasedAt ?? entry.releaseAt;
  return entry.availableOn && entry.availableOn > leaves ? entry.availableOn : leaves;
}

/** O Stripe só aceita um Pix que vence daqui a pelo menos 60 s. */
const PIX_MIN_WINDOW_MS = 60 * 1000;

/** `payBy`: fim da reserva. Faltando menos de um minuto, não dá mais tempo de pagar um Pix. */
export function paymentMethodsForService(
  serviceStartsAt: string,
  now: Date,
  payBy?: string
): PaymentMethod[] {
  const days = (new Date(serviceStartsAt).getTime() - now.getTime()) / (24 * HOUR_MS);
  const pixFits = !payBy || new Date(payBy).getTime() - now.getTime() >= PIX_MIN_WINDOW_MS;
  return days <= PIX_MAX_DAYS_BEFORE_SERVICE && pixFits ? ['card', 'pix'] : ['card'];
}

/**
 * Quanto o proprietário recebe depois dos reembolsos: a taxa da plataforma incide sobre o valor que ele
 * fica (D14), na mesma proporção da compra, arredondada para baixo a favor dele.
 */
export function partnerAmountAfterRefunds(params: {
  grossMinor: number;
  buyerFeesMinor: number;
  platformFeeMinor: number;
  refundedServiceMinor: number;
}): { platformFeeMinor: number; partnerAmountMinor: number } {
  const serviceValueMinor = Math.max(0, params.grossMinor - params.buyerFeesMinor);
  const keptMinor = Math.max(0, serviceValueMinor - params.refundedServiceMinor);
  if (serviceValueMinor === 0 || keptMinor === 0) {
    return { platformFeeMinor: 0, partnerAmountMinor: 0 };
  }
  const platformFeeMinor = Math.floor((params.platformFeeMinor * keptMinor) / serviceValueMinor);
  return { platformFeeMinor, partnerAmountMinor: keptMinor - platformFeeMinor };
}

/** O que fica com o parceiro depois das dívidas já descontadas. */
export function payoutNetMinor(entry: PayoutEntry): number {
  return Math.max(0, entry.partnerAmountMinor - (entry.offsetMinor ?? 0));
}

export function isPayoutOpen(entry: PayoutEntry): boolean {
  return entry.status === 'pending' || entry.status === 'on_hold';
}

/**
 * Pagar por fora segue o prazo do Stripe (AGENTS.md §8.1): 48 h depois do serviço e sem nada segurando a
 * venda além do valor que voltou ao comprador.
 */
export function isDueOutsideStripe(entry: PayoutEntry, now: Date): boolean {
  return (
    isPayoutOpen(entry) &&
    entry.releaseAt <= now.toISOString() &&
    (entry.holdReasons ?? []).every((reason) => reason === 'refund')
  );
}

/** Acrescenta uma retenção; `null` quando não muda nada (já retida assim, liberada ou cancelada). */
export function withHold(entry: PayoutEntry, reason: PayoutHoldReason): PayoutEntry | null {
  if (!isPayoutOpen(entry)) return null;
  const holds = entry.holdReasons ?? [];
  if (holds.includes(reason)) return null;
  // Retida, a venda não está mais parada por recusa: quando for solta, as 24 h começam de novo.
  const { transferRefusal: _paused, ...base } = entry;
  return { ...base, status: 'on_hold', holdReasons: [...holds, reason] };
}

/** Tira uma retenção; sem nenhuma, a entrada volta à fila do job. */
export function withoutHold(entry: PayoutEntry, reason: PayoutHoldReason): PayoutEntry | null {
  const holds = entry.holdReasons ?? [];
  if (entry.status !== 'on_hold' || !holds.includes(reason)) return null;
  const rest = holds.filter((hold) => hold !== reason);
  const { holdReasons: _previous, ...base } = entry;
  return rest.length > 0
    ? { ...base, status: 'on_hold', holdReasons: rest }
    : { ...base, status: 'pending' };
}
