import { createStaffGroupApplicationUseCase } from '../../../application/usecases/console/createStaffGroupApplicationUseCase';
import { decideStaffGrantApplicationUseCase } from '../../../application/usecases/console/decideStaffGrantApplicationUseCase';
import { proposeStaffGrantApplicationUseCase } from '../../../application/usecases/console/proposeStaffGrantApplicationUseCase';
import { revokeStaffGrantApplicationUseCase } from '../../../application/usecases/console/revokeStaffGrantApplicationUseCase';
import { updateStaffGroupApplicationUseCase } from '../../../application/usecases/console/updateStaffGroupApplicationUseCase';
import {
  getStaffGroupUseCase,
  listStaffGrantsUseCase,
  listStaffGroupsUseCase,
} from '../../../domain/staff';
import { handleStaff, parse } from './consoleHttp';
import { grantView, groupView } from './consoleViews';
import {
  grantDecisionSchema,
  grantListQuerySchema,
  grantProposeSchema,
  grantRevokeSchema,
  groupCreateSchema,
  groupUpdateSchema,
  idParamsSchema,
} from './schemas/consoleSchemas';

/** Grupos e concessões de papel (EQ4, EQ5, EQ9). */
export const ConsoleAccessController = {
  groups: handleStaff('groups', 200, async (actor) =>
    (await listStaffGroupsUseCase(actor)).map(groupView)
  ),

  group: handleStaff('group', 200, async (actor, req) => {
    const { id } = parse(idParamsSchema, req.params);
    return groupView(await getStaffGroupUseCase(actor, id));
  }),

  createGroup: handleStaff('createGroup', 201, async (actor, req) =>
    groupView(await createStaffGroupApplicationUseCase(actor, parse(groupCreateSchema, req.body)))
  ),

  updateGroup: handleStaff('updateGroup', 200, async (actor, req) => {
    const { id } = parse(idParamsSchema, req.params);
    const patch = parse(groupUpdateSchema, req.body);
    return groupView(await updateStaffGroupApplicationUseCase(actor, id, patch));
  }),

  grants: handleStaff('grants', 200, async (actor, req) =>
    (await listStaffGrantsUseCase(actor, parse(grantListQuerySchema, req.query))).map(grantView)
  ),

  propose: handleStaff('propose', 201, async (actor, req) =>
    grantView(await proposeStaffGrantApplicationUseCase(actor, parse(grantProposeSchema, req.body)))
  ),

  decide: handleStaff('decide', 200, async (actor, req) => {
    const { id } = parse(idParamsSchema, req.params);
    const body = parse(grantDecisionSchema, req.body);
    return grantView(await decideStaffGrantApplicationUseCase(actor, id, body));
  }),

  revoke: handleStaff('revoke', 200, async (actor, req) => {
    const { id } = parse(idParamsSchema, req.params);
    const body = parse(grantRevokeSchema, req.body);
    return grantView(await revokeStaffGrantApplicationUseCase(actor, id, body));
  }),
};
