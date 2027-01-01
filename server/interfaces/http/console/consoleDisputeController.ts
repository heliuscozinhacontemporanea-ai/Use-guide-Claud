import { acceptDisputeApplicationUseCase } from '../../../application/usecases/support/desk/dispute/acceptDisputeApplicationUseCase';
import { concludeDisputeApplicationUseCase } from '../../../application/usecases/support/desk/dispute/concludeDisputeApplicationUseCase';
import { sendDisputeDefenseApplicationUseCase } from '../../../application/usecases/support/desk/dispute/sendDisputeDefenseApplicationUseCase';
import { caseAction } from './caseAction';
import { parse } from './consoleHttp';
import {
  caseDisputeAcceptSchema,
  caseDisputeConclusionSchema,
  caseDisputeDefenseSchema,
} from './schemas/caseSchemas';

/** Compra contestada no banco, no console da equipe (D56). */
export const ConsoleDisputeController = {
  defend: caseAction('cases.disputeDefense', (actor, id, req) =>
    sendDisputeDefenseApplicationUseCase(
      actor,
      id,
      parse(caseDisputeDefenseSchema, req.body).addition
    )
  ),
  accept: caseAction('cases.disputeAcceptance', (actor, id, req) =>
    acceptDisputeApplicationUseCase(actor, id, parse(caseDisputeAcceptSchema, req.body))
  ),
  conclude: caseAction('cases.disputeConclusion', (actor, id, req) =>
    concludeDisputeApplicationUseCase(actor, id, parse(caseDisputeConclusionSchema, req.body))
  ),
};
