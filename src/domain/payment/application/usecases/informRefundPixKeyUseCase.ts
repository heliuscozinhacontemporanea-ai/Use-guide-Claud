import { receivablesApiAdapter } from '../../factory';
import type { PixKeyKind } from '../../types/refundRecovery';

export function informRefundPixKeyUseCase(id: string, key: { kind: PixKeyKind; value: string }) {
  return receivablesApiAdapter.informRefundPixKey(id, key);
}
