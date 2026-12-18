import { createStaffGroupApplicationUseCase } from '../../../application/usecases/console/createStaffGroupApplicationUseCase';
import { decideStaffGrantApplicationUseCase } from '../../../application/usecases/console/decideStaffGrantApplicationUseCase';
import { keepStaffGrantApplicationUseCase } from '../../../application/usecases/console/keepStaffGrantApplicationUseCase';
import { proposeStaffGrantApplicationUseCase } from '../../../application/usecases/console/proposeStaffGrantApplicationUseCase';
import { revokeStaffGrantApplicationUseCase } from '../../../application/usecases/console/revokeStaffGrantApplicationUseCase';
import { updateStaffGroupApplicationUseCase } from '../../../application/usecases/console/updateStaffGroupApplicationUseCase';
import {
  getStaffGroupUseCase,
  getStaffHandoverOptionsUseCase,
  listStaffGrantsUseCase,
  listStaffGroupsUseCase,
  listStaffReviewUseCase,
} from '../../../domain/staff';
import { handleStaff, parse } from './consoleHttp';
import { grantView, groupView, handoverView, reviewView } from './consoleViews';
import {
  grantDecisionSchema,
  grantListQuerySchema,
  grantProposeSchema,
  grantRevokeSchema,
  groupCreateSchema,
  groupOwnersQuerySchema,
  groupUpdateSchema,
  idParamsSchema,
} from './schemas/consoleSchemas';

/** Grupos, quem cuida deles, concessões de papel e revisão trimestral (EQ4, EQ5, EQ9, EQ11). */
export const ConsoleAccessController = {
  groups: handleStaff('groups', 200, async (actor) =>
    (await listStaffGroupsUseCase(actor)).map(groupView)
  ),

  group: handleStaff('group', 200, async (actor, req) => {
    const { id } = parse(idParamsSchema, req.params);
    return groupView(await getStaffGroupUseCase(actor, id));
  }),

  groupOwners: handleStaff('groupOwners', 200, async (actor, req) => {
    const { uid, grantId } = parse(groupOwnersQuerySchema, req.query);
    const subject = uid
      ? { kind: 'offboard' as const, uid }
      : grantId
        ? { kind: 'revoke' as const, grantId }
        : { kind: 'owner' as const };
    return handoverView(await getStaffHandoverOptionsUseCase(actor, subject));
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

  review: handleStaff('review', 200, async (actor) =>
    reviewView(await listStaffReviewUseCase(actor))
  ),

  keep: handleStaff('keep', 200, async (actor, req) => {
    const { id } = parse(idParamsSchema, req.params);
    return grantView(await keepStaffGrantApplicationUseCase(actor, id));
  }),
};
