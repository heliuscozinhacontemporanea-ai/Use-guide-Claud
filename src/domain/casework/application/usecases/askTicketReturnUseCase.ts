import { getCaseworkApi } from '../../factory';
import type { ReturnRequestInput } from '../../types/casework';

export function askTicketReturnUseCase(id: string, input: ReturnRequestInput) {
  return getCaseworkApi().askReturn(id, input);
}
