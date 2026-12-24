import { getCaseAfterActionApplicationUseCase } from '../../../application/usecases/support/desk/getCaseAfterActionApplicationUseCase';
import type { SupportCase } from '../../../domain/casework';
import type { StaffActor } from '../../../domain/staff';
import { caseDetailView } from './caseViews';
import { handleStaff, parse, type StaffRequest } from './consoleHttp';
import { idParamsSchema } from './schemas/consoleSchemas';

export async function caseAfterAction(actor: StaffActor, supportCase: SupportCase) {
  const view = await getCaseAfterActionApplicationUseCase(actor, supportCase);
  return view && caseDetailView(view);
}

/** Ação sobre um caso: devolve o caso como ficou, ou `null` se saiu do alcance de quem agiu. */
export function caseAction(
  operation: string,
  run: (actor: StaffActor, id: string, req: StaffRequest) => Promise<SupportCase>
) {
  return handleStaff(operation, 200, async (actor, req) =>
    caseAfterAction(actor, await run(actor, parse(idParamsSchema, req.params).id, req))
  );
}
