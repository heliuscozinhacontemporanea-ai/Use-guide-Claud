import { isCancellationPolicyAllowed } from '../../../shared/kernel/cancellationPolicy';
import {
  isBelowAbsorbMinimum,
  type PlatformFeeConfig,
  type ServiceFeeMode,
} from '../../../shared/kernel/platformFees';
import { BookingDomainError } from '../errors/bookingDomainError';
import {
  type BookableOffer,
  type BookableOfferKind,
  cancellationFamilyOf,
} from '../types/bookingTypes';
import { HOURLY_PRICE_OPTION_ID } from '../types/fleetTypes';

export function assertPolicyForKind(kind: BookableOfferKind, policy: string): void {
  if (!isCancellationPolicyAllowed(cancellationFamilyOf(kind), policy)) {
    throw new BookingDomainError(
      'VALIDATION_ERROR',
      'Política de cancelamento não disponível para este tipo de oferta.'
    );
  }
}

/** Entrada de atração é sempre por pessoa; venda por grupo precisa do tamanho do grupo (D20). */
export function assertSellingUnit(
  kind: BookableOfferKind,
  unit: BookableOffer['sellingUnit'],
  groupMaxPeople: number | undefined
): void {
  if (unit !== 'group') return;
  if (kind === 'private_entry') {
    throw new BookingDomainError('VALIDATION_ERROR', 'Entrada de atração é vendida por pessoa.');
  }
  if (!groupMaxPeople) {
    throw new BookingDomainError(
      'VALIDATION_ERROR',
      'Informe quantas pessoas cabem em cada grupo.'
    );
  }
  // Veículo de aluguel pode levar uma pessoa só (bicicleta); grupo de passeio tem ao menos duas.
  if (kind === 'tour' && groupMaxPeople < 2) {
    throw new BookingDomainError('VALIDATION_ERROR', 'O grupo do passeio tem ao menos 2 pessoas.');
  }
}

export function assertValidPricing(pricing: BookableOffer['pricing']): void {
  if (pricing.priceOptions.length === 0) {
    throw new BookingDomainError('VALIDATION_ERROR', 'Informe ao menos uma opção de preço.');
  }
  for (const option of pricing.priceOptions) {
    if (!Number.isInteger(option.unitAmountMinor) || option.unitAmountMinor <= 0) {
      throw new BookingDomainError(
        'VALIDATION_ERROR',
        'Preço deve ser um valor inteiro em centavos.'
      );
    }
  }
}

/** O parceiro só assume a taxa de serviço em preço a partir do mínimo: abaixo dele, não receberia nada (D57). */
export function assertAbsorbMinimum(
  mode: ServiceFeeMode,
  { pricing, fleet }: Pick<BookableOffer, 'pricing' | 'fleet'>,
  fees: PlatformFeeConfig | null
): void {
  if (mode !== 'absorb') return;
  if (!fees) {
    throw new BookingDomainError('SERVICE_UNAVAILABLE', 'Taxas indisponíveis no momento.');
  }
  // Por hora, a unidade vendida é o mínimo de horas: é o menor valor que alguém paga.
  const minHours = fleet?.custom?.mode === 'hours' ? fleet.custom.minHours : 1;
  const unitPrices = pricing.priceOptions.map(({ id, unitAmountMinor }) =>
    id === HOURLY_PRICE_OPTION_ID ? unitAmountMinor * minHours : unitAmountMinor
  );
  if (unitPrices.some((price) => isBelowAbsorbMinimum(price, mode, fees))) {
    throw new BookingDomainError(
      'ABSORB_PRICE_TOO_LOW',
      'Preço baixo demais para você assumir a taxa de serviço.'
    );
  }
}
