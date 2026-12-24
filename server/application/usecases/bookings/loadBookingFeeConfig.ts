import { BookingDomainError } from '../../../domain/bookings';
import {
  type PlatformFeeConfig,
  PlatformFeeConfigError,
  resolvePlatformFeeConfig,
} from '../../../shared/kernel/platformFees';

/** Taxas da plataforma; sem elas a venda para (AGENTS.md §2.2.5). */
export function loadBookingFeeConfig(): PlatformFeeConfig {
  try {
    return resolvePlatformFeeConfig();
  } catch (error) {
    if (error instanceof PlatformFeeConfigError) {
      // O nome da variável que falta fica só no log.
      console.error(
        { domain: 'bookings', operation: 'loadFeeConfig' },
        'taxas da plataforma não configuradas',
        { message: error.message }
      );
      throw new BookingDomainError('SERVICE_UNAVAILABLE', 'Reservas indisponíveis no momento.');
    }
    throw error;
  }
}
