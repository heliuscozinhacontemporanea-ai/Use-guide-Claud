import type { TFunction } from 'i18next';
import {
  getOperatingStatus,
  type OperatingHours,
} from '../../../shared/utils/operatingHoursStatus';
import { PLATFORM_TIME_ZONE } from '../../../shared/utils/timeZones';
import {
  buyerBaseOf,
  type MethodPrice,
  methodPricesOf,
  type PlatformFees,
  priceMethodsFor,
} from '../../../shared/utils/platformFees';
import type { ListingCardSummary } from '../types/cardSummary';
import type { GuideItem } from '../types/guide';

// Até 3 dias o prazo fica em horas ("48 h antes"), como na política; depois, em dias.
const HOURS_LIMIT_FOR_DAYS = 72;

/** Duração da oferta: "5 h", "1 h 30 min", "45 min". */
export function durationLabel(t: TFunction, minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return t('explore.card.minutes', { count: rest });
  if (rest === 0) return t('explore.card.hours', { count: hours });
  return t('explore.card.hoursMinutes', { hours, minutes: rest });
}

export function freeCancellationLabel(t: TFunction, hours: number): string {
  return hours < HOURS_LIMIT_FOR_DAYS || hours % 24 !== 0
    ? t('explore.card.freeCancelHours', { count: hours })
    : t('explore.card.freeCancelDays', { count: hours / 24 });
}

/**
 * O "a partir de" com todas as taxas, na forma de pagar que vem primeiro no idioma (D57). O dia do serviço
 * ainda não foi escolhido, por isso o Pix entra na conta.
 */
export function cardFullPrice(
  summary: ListingCardSummary,
  fees: PlatformFees,
  language: string
): MethodPrice | null {
  // Por hora, a taxa é uma por veículo: a conta usa o menor aluguel e volta para o preço da hora.
  const hours = summary.priceUnit === 'hour' ? (summary.minHours ?? 1) : 1;
  const base = buyerBaseOf(
    [{ priceMinor: summary.fromPriceMinor * hours, quantity: 1 }],
    { family: summary.feeFamily, mode: summary.serviceFeeMode },
    fees
  );
  const [first] = methodPricesOf(base, fees, priceMethodsFor(language));
  if (!first) return null;
  return { ...first, totalMinor: Math.ceil(first.totalMinor / hours) };
}

export type CardBenefit =
  | { kind: 'cancellation'; hours: number }
  | { kind: 'open'; closesAt: string }
  | { kind: 'breakfast' };

/**
 * A única linha de benefício do cartão de vitrine (DESIGN.md §8): cancelamento grátis, se a oferta
 * tem; senão "aberto agora", na hora do lugar; senão café da manhã incluso na hospedagem.
 */
export function cardBenefit(item: GuideItem, now: Date): CardBenefit | null {
  const freeHours = item.cardSummary?.freeCancellationHours;
  if (freeHours !== undefined) return { kind: 'cancellation', hours: freeHours };
  const hours = item.operationalInfo?.operatingHours as OperatingHours | undefined;
  const status = getOperatingStatus(hours, now, item.timeZone ?? PLATFORM_TIME_ZONE);
  if (status?.state === 'open' && status.closesAt) {
    return { kind: 'open', closesAt: status.closesAt };
  }
  if (item.category === 'hotel' && item.operationalInfo?.breakfast?.included) {
    return { kind: 'breakfast' };
  }
  return null;
}
