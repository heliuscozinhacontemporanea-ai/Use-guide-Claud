import { getServiceProofAtUseCase } from '../../../domain/bookings';
import { getFirstCheckInOfOrderUseCase } from '../../../domain/ticketing';
import type { SupportPurchase } from '../support/supportPurchase';

/** Primeira prova de que a compra foi usada: a entrada do ingresso ou o serviço da reserva (D14, D20). */
export function proofOfUseAt(purchase: SupportPurchase): Promise<string | null> {
  return purchase.type === 'ticket_order'
    ? getFirstCheckInOfOrderUseCase(purchase.subject.id)
    : getServiceProofAtUseCase(purchase.subject.id);
}
