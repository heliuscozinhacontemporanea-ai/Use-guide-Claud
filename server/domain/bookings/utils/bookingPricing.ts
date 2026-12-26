import { type PlatformFeeConfig, saleFeesOf } from '../../../shared/kernel/platformFees';
import { BookingDomainError } from '../errors/bookingDomainError';
import { type BookableOffer, type BookingLine, feeFamilyOf } from '../types/bookingTypes';

export interface PricedBooking {
  lines: BookingLine[];
  participantsCount: number;
  subtotalMinor: number;
  discountMinor: number;
  serviceFeeMinor: number;
  platformFeeMinor: number;
  paymentFeeMinor: number;
  /** Sem a taxa de transação: ela depende da forma de pagar e entra quando a reserva é paga. */
  totalMinor: number;
}

/** Desconto do cupom em cada unidade, por linha escolhida. */
export type LineDiscounts = (lines: BookingLine[]) => number[][];

/**
 * Preço sempre recalculado no backend a partir da oferta (AGENTS.md §8.5). A taxa de serviço é de cada
 * pessoa, grupo ou veículo, pelo preço depois do cupom (D57); paga o comprador ou, se quis, o parceiro.
 */
export function priceBookingLines(
  offer: Pick<BookableOffer, 'kind' | 'pricing' | 'maxParticipantsPerBooking' | 'serviceFeeMode'>,
  requested: Array<{ priceOptionId: string; quantity: number }>,
  feeConfig: PlatformFeeConfig,
  discountsOf: LineDiscounts = (lines) => lines.map(() => [])
): PricedBooking {
  if (requested.length === 0) {
    throw new BookingDomainError('VALIDATION_ERROR', 'Selecione ao menos um item.');
  }
  const seen = new Set<string>();
  const lines = requested.map((request) => {
    if (seen.has(request.priceOptionId)) {
      throw new BookingDomainError('VALIDATION_ERROR', 'Opção de preço repetida.');
    }
    seen.add(request.priceOptionId);
    const option = offer.pricing.priceOptions.find((item) => item.id === request.priceOptionId);
    if (!option) {
      throw new BookingDomainError('VALIDATION_ERROR', 'Opção de preço inválida.');
    }
    if (!Number.isInteger(request.quantity) || request.quantity < (option.minQuantity ?? 1)) {
      throw new BookingDomainError('VALIDATION_ERROR', 'Quantidade inválida.');
    }
    if (option.maxQuantity !== undefined && request.quantity > option.maxQuantity) {
      throw new BookingDomainError('VALIDATION_ERROR', 'Quantidade acima do permitido.');
    }
    return {
      priceOptionId: option.id,
      label: option.label,
      quantity: request.quantity,
      unitAmountMinor: option.unitAmountMinor,
    };
  });

  const participantsCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  if (participantsCount > offer.maxParticipantsPerBooking) {
    throw new BookingDomainError('VALIDATION_ERROR', 'Número de participantes acima do limite.');
  }
  const subtotalMinor = lines.reduce((sum, line) => sum + line.quantity * line.unitAmountMinor, 0);
  const discounts = discountsOf(lines);
  const unitNets = lines.flatMap((line, index) =>
    Array.from(
      { length: line.quantity },
      (_, unit) => line.unitAmountMinor - (discounts[index]?.[unit] ?? 0)
    )
  );
  const netMinor = unitNets.reduce((sum, net) => sum + net, 0);
  const fees = saleFeesOf(
    unitNets,
    { family: feeFamilyOf(offer.kind), mode: offer.serviceFeeMode },
    feeConfig
  );
  return {
    lines,
    participantsCount,
    subtotalMinor,
    discountMinor: subtotalMinor - netMinor,
    ...fees,
    paymentFeeMinor: 0,
    totalMinor: netMinor + fees.serviceFeeMinor,
  };
}
