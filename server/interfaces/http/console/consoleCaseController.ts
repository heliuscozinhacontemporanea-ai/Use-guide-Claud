import { askTicketReturnApplicationUseCase } from '../../../application/usecases/support/desk/askTicketReturnApplicationUseCase';
import { claimCaseApplicationUseCase } from '../../../application/usecases/support/desk/claimCaseApplicationUseCase';
import { fixIncidentApplicationUseCase } from '../../../application/usecases/support/desk/fixIncidentApplicationUseCase';
import { forwardCaseApplicationUseCase } from '../../../application/usecases/support/desk/forwardCaseApplicationUseCase';
import { getCaseAfterActionApplicationUseCase } from '../../../application/usecases/support/desk/getCaseAfterActionApplicationUseCase';
import { getDeskCaseApplicationUseCase } from '../../../application/usecases/support/desk/getDeskCaseApplicationUseCase';
import { listDeskCasesApplicationUseCase } from '../../../application/usecases/support/desk/listDeskCasesApplicationUseCase';
import { openPurchaseRecordApplicationUseCase } from '../../../application/usecases/support/desk/openPurchaseRecordApplicationUseCase';
import { recordContactApplicationUseCase } from '../../../application/usecases/support/desk/recordContactApplicationUseCase';
import { refundAppFailureApplicationUseCase } from '../../../application/usecases/support/desk/refundAppFailureApplicationUseCase';
import { releaseCaseApplicationUseCase } from '../../../application/usecases/support/desk/releaseCaseApplicationUseCase';
import { reopenCaseApplicationUseCase } from '../../../application/usecases/support/desk/reopenCaseApplicationUseCase';
import { replyCaseApplicationUseCase } from '../../../application/usecases/support/desk/replyCaseApplicationUseCase';
import { reportAppFailureApplicationUseCase } from '../../../application/usecases/support/desk/reportAppFailureApplicationUseCase';
import { returnTicketByTeamApplicationUseCase } from '../../../application/usecases/support/desk/returnTicketByTeamApplicationUseCase';
import { searchConsoleApplicationUseCase } from '../../../application/usecases/support/desk/searchConsoleApplicationUseCase';
import type { SupportCase } from '../../../domain/casework';
import type { StaffActor } from '../../../domain/staff';
import { caseDetailView, casePageView, caseSummaryView } from './caseViews';
import { handleStaff, parse, type StaffRequest } from './consoleHttp';
import {
  caseAppFailureRefundSchema,
  caseContactSchema,
  caseForwardSchema,
  caseIncidentSchema,
  caseListQuerySchema,
  caseManualReturnSchema,
  caseReopenSchema,
  caseReplySchema,
  caseReturnRequestSchema,
  consoleSearchSchema,
  recordOpeningSchema,
} from './schemas/caseSchemas';
import { idParamsSchema } from './schemas/consoleSchemas';

async function afterAction(actor: StaffActor, supportCase: SupportCase) {
  const view = await getCaseAfterActionApplicationUseCase(actor, supportCase);
  return view && caseDetailView(view);
}

/** Ação sobre um caso: devolve o caso como ficou, ou `null` se saiu do alcance de quem agiu. */
function caseAction(
  operation: string,
  run: (actor: StaffActor, id: string, req: StaffRequest) => Promise<SupportCase>
) {
  return handleStaff(operation, 200, async (actor, req) =>
    afterAction(actor, await run(actor, parse(idParamsSchema, req.params).id, req))
  );
}

/** Busca, ficha da compra e atendimentos do console (D54). */
export const ConsoleCaseController = {
  search: handleStaff('cases.search', 200, (actor, req) =>
    searchConsoleApplicationUseCase(actor, parse(consoleSearchSchema, req.body).text)
  ),

  openRecord: handleStaff('cases.openRecord', 200, (actor, req) => {
    const { reason, ...ref } = parse(recordOpeningSchema, req.body);
    return openPurchaseRecordApplicationUseCase(actor, ref, reason);
  }),

  contact: handleStaff('cases.contact', 201, async (actor, req) => {
    const { type, id, ...contact } = parse(caseContactSchema, req.body);
    return caseSummaryView(await recordContactApplicationUseCase(actor, { type, id }, contact));
  }),

  list: handleStaff('cases.list', 200, async (actor, req) => {
    const { view, ...page } = parse(caseListQuerySchema, req.query);
    return casePageView(await listDeskCasesApplicationUseCase(actor, view, page));
  }),

  detail: handleStaff('cases.detail', 200, async (actor, req) =>
    caseDetailView(await getDeskCaseApplicationUseCase(actor, parse(idParamsSchema, req.params).id))
  ),

  claim: caseAction('cases.claim', claimCaseApplicationUseCase),
  release: caseAction('cases.release', releaseCaseApplicationUseCase),
  reply: caseAction('cases.reply', (actor, id, req) =>
    replyCaseApplicationUseCase(actor, id, parse(caseReplySchema, req.body))
  ),
  forward: caseAction('cases.forward', (actor, id, req) =>
    forwardCaseApplicationUseCase(actor, id, parse(caseForwardSchema, req.body))
  ),
  reopen: caseAction('cases.reopen', (actor, id, req) =>
    reopenCaseApplicationUseCase(actor, id, parse(caseReopenSchema, req.body).reason)
  ),
  askReturn: caseAction('cases.askReturn', (actor, id, req) =>
    askTicketReturnApplicationUseCase(actor, id, parse(caseReturnRequestSchema, req.body))
  ),
  returnByTeam: caseAction('cases.returnByTeam', (actor, id, req) =>
    returnTicketByTeamApplicationUseCase(actor, id, parse(caseManualReturnSchema, req.body))
  ),
  reportFailure: caseAction('cases.reportFailure', (actor, id, req) =>
    reportAppFailureApplicationUseCase(actor, id, parse(caseIncidentSchema, req.body).note)
  ),
  fixIncident: caseAction('cases.fixIncident', (actor, id, req) =>
    fixIncidentApplicationUseCase(actor, id, parse(caseIncidentSchema, req.body).note)
  ),

  refundAppFailure: handleStaff('cases.refundAppFailure', 200, async (actor, req) => {
    const { id } = parse(idParamsSchema, req.params);
    const { supportCase, outcome } = await refundAppFailureApplicationUseCase(
      actor,
      id,
      parse(caseAppFailureRefundSchema, req.body)
    );
    return { case: await afterAction(actor, supportCase), outcome };
  }),
};
