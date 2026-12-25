import { checkInService } from '../factory';

export function getFirstCheckInOfOrderUseCase(orderId: string): Promise<string | null> {
  return checkInService.firstCheckInOfOrder(orderId);
}
