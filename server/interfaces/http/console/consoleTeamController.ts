import { inviteStaffMemberApplicationUseCase } from '../../../application/usecases/console/inviteStaffMemberApplicationUseCase';
import { listConsoleAuditApplicationUseCase } from '../../../application/usecases/console/listConsoleAuditApplicationUseCase';
import { offboardStaffMemberApplicationUseCase } from '../../../application/usecases/console/offboardStaffMemberApplicationUseCase';
import { revokeStaffInviteApplicationUseCase } from '../../../application/usecases/console/revokeStaffInviteApplicationUseCase';
import {
  getStaffMemberUseCase,
  listStaffInvitesUseCase,
  listStaffMembersUseCase,
  listStaffRolesUseCase,
} from '../../../domain/staff';
import { handleStaff, parse } from './consoleHttp';
import { auditEntryView, inviteView, memberView, roleView } from './consoleViews';
import {
  auditQuerySchema,
  idParamsSchema,
  inviteCreateSchema,
  inviteListQuerySchema,
  inviteRevokeSchema,
  memberListQuerySchema,
  offboardSchema,
  uidParamsSchema,
} from './schemas/consoleSchemas';

/** Equipe (EQ1–EQ3, EQ6, EQ7, EQ10) e Auditoria. */
export const ConsoleTeamController = {
  roles: handleStaff('roles', 200, () => listStaffRolesUseCase().map(roleView)),

  members: handleStaff('members', 200, async (actor, req) => {
    const page = await listStaffMembersUseCase(actor, parse(memberListQuerySchema, req.query));
    const now = new Date();
    return { items: page.items.map((item) => memberView(item, now)), nextCursor: page.nextCursor };
  }),

  member: handleStaff('member', 200, async (actor, req) => {
    const { uid } = parse(uidParamsSchema, req.params);
    return memberView(await getStaffMemberUseCase(actor, uid), new Date());
  }),

  offboard: handleStaff('offboard', 200, async (actor, req) => {
    const { uid } = parse(uidParamsSchema, req.params);
    const body = parse(offboardSchema, req.body);
    return memberView(await offboardStaffMemberApplicationUseCase(actor, uid, body), new Date());
  }),

  invites: handleStaff('invites', 200, async (actor, req) => {
    const { status } = parse(inviteListQuerySchema, req.query);
    const now = new Date();
    return (await listStaffInvitesUseCase(actor, status)).map((invite) => inviteView(invite, now));
  }),

  invite: handleStaff('invite', 201, async (actor, req) => {
    const issued = await inviteStaffMemberApplicationUseCase(
      actor,
      parse(inviteCreateSchema, req.body)
    );
    return { invite: inviteView(issued.invite, new Date()), token: issued.token };
  }),

  revokeInvite: handleStaff('revokeInvite', 200, async (actor, req) => {
    const { id } = parse(idParamsSchema, req.params);
    const body = parse(inviteRevokeSchema, req.body);
    return inviteView(await revokeStaffInviteApplicationUseCase(actor, id, body), new Date());
  }),

  audit: handleStaff('audit', 200, async (actor, req) => {
    const query = parse(auditQuerySchema, req.query);
    const { targetType, targetId, ...rest } = query;
    const target = targetType && targetId ? { type: targetType, id: targetId } : undefined;
    const page = await listConsoleAuditApplicationUseCase(actor, {
      ...rest,
      ...(target ? { target } : {}),
    });
    return { entries: page.entries.map(auditEntryView), nextCursor: page.nextCursor };
  }),
};
