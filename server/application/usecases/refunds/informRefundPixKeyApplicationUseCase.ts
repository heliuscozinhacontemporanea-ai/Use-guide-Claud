import { recordCasePixKeyReceivedUseCase } from '../../../domain/casework';
import {
  type MyRefundRecoveryView,
  type PixKeyKind,
  receiveRefundPixKeyUseCase,
  toMyRecoveryView,
} from '../../../domain/payment';

/** O comprador diz para onde enviar o Pix, e o caso volta para quem paga (D56, tela r2). */
export async function informRefundPixKeyApplicationUseCase(
  recipientUid: string,
  recoveryId: string,
  input: { kind: PixKeyKind; value: string }
): Promise<MyRefundRecoveryView> {
  const recovery = await receiveRefundPixKeyUseCase(recoveryId, recipientUid, input);
  // Se este passo falhar, a pessoa envia de novo: os dois aceitam repetição.
  if (recovery.caseId) await recordCasePixKeyReceivedUseCase(recovery.caseId);
  return toMyRecoveryView(recovery);
}
