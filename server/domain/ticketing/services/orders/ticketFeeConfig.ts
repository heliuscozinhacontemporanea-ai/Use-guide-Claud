import {
  type PlatformFeeConfig,
  PlatformFeeConfigError,
  resolvePlatformFeeConfig,
} from '../../../../shared/kernel/platformFees';
import { TicketingDomainError } from '../../errors/ticketingDomainError';

/** Taxas da plataforma; sem elas a venda para (AGENTS.md §2.2.5). */
export function loadTicketFeeConfig(): PlatformFeeConfig {
  try {
    return resolvePlatformFeeConfig();
  } catch (error) {
    if (error instanceof PlatformFeeConfigError) {
      // O nome da variável que falta fica só no log.
      console.error(
        { domain: 'ticketing', operation: 'order.fees' },
        'taxas da plataforma não configuradas',
        { reason: error.message }
      );
      throw new TicketingDomainError('SERVICE_UNAVAILABLE', 'Vendas indisponíveis no momento.');
    }
    throw error;
  }
}
