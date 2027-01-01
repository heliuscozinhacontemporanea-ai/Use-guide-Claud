import { ticketRefundService } from '../factory';
import type { Refund, RefundStatusOptions } from '../types/ticketingTypes';

export async function finalizeTicketRefundStatusUseCase(
  refundId: string,
  status: Refund['status'],
  providerRefundId?: string | null,
  options?: RefundStatusOptions
): Promise<Refund> {
  return ticketRefundService.finalizeRefundStatus(refundId, status, providerRefundId, options);
}
