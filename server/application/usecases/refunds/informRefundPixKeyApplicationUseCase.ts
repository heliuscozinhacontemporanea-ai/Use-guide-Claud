import { recordCasePixKeyReceivedUseCase } from '../../../domain/casework';
import {
  type BuyerRefundRecoveryView,
  type PixKeyKind,
  receiveRefundPixKeyUseCase,
  toBuyerRecoveryView,
} from '../../../domain/payment';

/** O comprador diz para onde enviar o Pix, e o caso volta para quem paga (D56, tela r2). */
export async function informRefundPixKeyApplicationUseCase(
  buyerUid: string,
  recoveryId: string,
  input: { kind: PixKeyKind; value: string }
): Promise<BuyerRefundRecoveryView> {
  const recovery = await receiveRefundPixKeyUseCase(recoveryId, buyerUid, input);
  // Se este passo falhar, a pessoa envia de novo: os dois aceitam repetição.
  if (recovery.caseId) await recordCasePixKeyReceivedUseCase(recovery.caseId);
  return toBuyerRecoveryView(recovery);
}
