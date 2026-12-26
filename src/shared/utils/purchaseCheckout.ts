import type { Translate } from '../i18n/translate';
import { formatBusinessDate, formatSessionLabel } from './businessDateTime';
import type { LocalizedTextView } from './localizedText';
import { placeTimeSuffix } from './placeTime';

/** O que se conta na compra: ingressos, pessoas, grupos ou veículos. */
export type PurchaseUnit = 'ticket' | 'person' | 'group' | 'vehicle';

/** Até quando cancelar devolve dinheiro; `null` quando já não devolve. */
export interface CancellationTerms {
  fullUntil: string | null;
  withFeesUntil: string | null;
  partial: { percent: number; until: string } | null;
}

export interface PaymentQuote {
  transactionFeeMinor: number;
  totalMinor: number;
}

/** Resumo da tela de pagar (D56), montado pelo servidor e igual para ingressos e reservas. */
export interface PurchaseCheckout {
  title: string;
  startsAt: string;
  endsAt: string | null;
  timeZone: string | null;
  city: string | null;
  unit: PurchaseUnit;
  quantity: number;
  lines: Array<{ label: LocalizedTextView | null; quantity: number; unitAmountMinor: number }>;
  subtotalMinor: number;
  discountMinor: number;
  serviceFeeMinor: number;
  /** Taxa de transação; zero até pagar, porque depende da forma escolhida em `quotes`. */
  paymentFeeMinor: number;
  totalMinor: number;
  /** Quanto custa em cada forma de pagar (D57); `null` quando já não há o que pagar. */
  quotes: { pix: PaymentQuote | null; card: PaymentQuote } | null;
  cancellation: CancellationTerms;
  /** CNPJ só com os números. */
  seller: { name: string; cnpj: string } | null;
}

/** Compra com o pagamento aberto. */
export interface PurchasePayment {
  checkout: PurchaseCheckout;
}

/** O toque em "Pagar": a forma escolhida e o total que a pessoa viu. */
export interface PayPurchaseInput {
  method: { type: 'pix' } | { type: 'card'; confirmationTokenId: string };
  acceptedTotalMinor: number;
  /** Uma por toque: o servidor não cobra duas vezes o mesmo pedido. */
  attemptKey: string;
}

export type PayPurchaseResult =
  /** Nada foi cobrado: o total é maior do que o visto e precisa do "sim" da pessoa. */
  | {
      outcome: 'total_changed';
      foreignCard: boolean;
      transactionFeeMinor: number;
      totalMinor: number;
    }
  | {
      outcome: 'submitted';
      paymentIntentId: string;
      status: 'succeeded' | 'processing' | 'requires_action' | 'declined' | 'canceled';
      /** Só para abrir o QR do Pix ou a confirmação do banco. */
      clientSecret: string | null;
      declineCode: string | null;
    };

const placeOf = ({ timeZone, city }: PurchaseCheckout) => ({
  timeZone: timeZone ?? undefined,
  city: city ?? undefined,
});

/** "Sáb., 9 de jan. · 08:00 – 12:00 · 3 pessoas", na hora do lugar (D28). */
export function purchaseWhenLine(
  t: Translate,
  checkout: PurchaseCheckout,
  language: string
): string {
  const place = placeOf(checkout);
  const { startsAt, endsAt, unit, quantity } = checkout;
  const dayOf = (iso: string) =>
    formatBusinessDate(iso, 'en-CA', { dateStyle: 'short' }, place.timeZone);
  const timeOf = (iso: string) =>
    formatBusinessDate(iso, language, { hour: '2-digit', minute: '2-digit' }, place.timeZone);
  // No evento, só a hora de começar; no aluguel que vira o dia, o dia da devolução também.
  const end =
    unit === 'ticket' || !endsAt
      ? ''
      : ` – ${dayOf(endsAt) === dayOf(startsAt) ? timeOf(endsAt) : formatSessionLabel(endsAt, language, place.timeZone)}`;
  return [
    `${formatSessionLabel(startsAt, language, place.timeZone)}${end}${placeTimeSuffix(t, place, startsAt)}`,
    t(`checkout.units.${unit}`, { count: quantity }),
  ].join(' · ');
}

/** "31 de dez., 11:00": o prazo de cancelar na hora do lugar; o fuso já está na data do serviço. */
export function cancelUntilLabel(iso: string, language: string, timeZone: string | null): string {
  return formatBusinessDate(
    iso,
    language,
    { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' },
    timeZone ?? undefined
  );
}

/** "12.345.678/0001-90"; CNPJ com letras (formato de 2026) segue o mesmo desenho. */
export function formatCnpj(cnpj: string): string {
  return cnpj.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5');
}
