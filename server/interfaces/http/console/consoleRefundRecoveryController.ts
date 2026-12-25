import { askAnotherPixKeyApplicationUseCase } from '../../../application/usecases/support/desk/refundRecovery/askAnotherPixKeyApplicationUseCase';
import { decideRefundPixApplicationUseCase } from '../../../application/usecases/support/desk/refundRecovery/decideRefundPixApplicationUseCase';
import { markRefundPaidByPixApplicationUseCase } from '../../../application/usecases/support/desk/refundRecovery/markRefundPaidByPixApplicationUseCase';
import { requestRefundPixApplicationUseCase } from '../../../application/usecases/support/desk/refundRecovery/requestRefundPixApplicationUseCase';
import { retryRefundApplicationUseCase } from '../../../application/usecases/support/desk/refundRecovery/retryRefundApplicationUseCase';
import { revealRefundPixKeyApplicationUseCase } from '../../../application/usecases/support/desk/refundRecovery/revealRefundPixKeyApplicationUseCase';
import { caseAction, caseAfterAction } from './caseAction';
import { handleStaff, parse } from './consoleHttp';
import {
  casePixDecisionSchema,
  casePixKeyProblemSchema,
  casePixPaidSchema,
} from './schemas/caseSchemas';
import { idParamsSchema } from './schemas/consoleSchemas';

/** Reembolso recusado, no console da equipe (D56). */
export const ConsoleRefundRecoveryController = {
  retry: handleStaff('cases.refundRetry', 200, async (actor, req) => {
    const { id } = parse(idParamsSchema, req.params);
    const { supportCase, outcome } = await retryRefundApplicationUseCase(actor, id);
    return { case: await caseAfterAction(actor, supportCase), outcome };
  }),

  requestPix: caseAction('cases.pixRequest', requestRefundPixApplicationUseCase),
  decidePix: caseAction('cases.pixDecision', (actor, id, req) =>
    decideRefundPixApplicationUseCase(actor, id, parse(casePixDecisionSchema, req.body))
  ),

  // POST de propósito: a chave não vai no endereço nem fica em cache (AGENTS.md §7.6).
  revealKey: handleStaff('cases.pixKeyReading', 200, (actor, req) =>
    revealRefundPixKeyApplicationUseCase(actor, parse(idParamsSchema, req.params).id)
  ),
  askAnotherKey: caseAction('cases.pixKeyProblem', (actor, id, req) =>
    askAnotherPixKeyApplicationUseCase(actor, id, parse(casePixKeyProblemSchema, req.body).reason)
  ),
  markPaid: caseAction('cases.pixPayment', (actor, id, req) =>
    markRefundPaidByPixApplicationUseCase(
      actor,
      id,
      parse(casePixPaidSchema, req.body).transactionCode
    )
  ),
};
