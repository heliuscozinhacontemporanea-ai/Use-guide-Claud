import type { Request } from 'express';
import { acceptStaffInviteApplicationUseCase } from '../../../application/usecases/console/acceptStaffInviteApplicationUseCase';
import { completeStaffOnboardingStepApplicationUseCase } from '../../../application/usecases/console/completeStaffOnboardingStepApplicationUseCase';
import { declareStaffAccountsApplicationUseCase } from '../../../application/usecases/console/declareStaffAccountsApplicationUseCase';
import { getConsoleMeApplicationUseCase } from '../../../application/usecases/console/getConsoleMeApplicationUseCase';
import { revokeOwnStaffSessionsApplicationUseCase } from '../../../application/usecases/console/revokeOwnStaffSessionsApplicationUseCase';
import { handlePublic, handleStaff, parse } from './consoleHttp';
import { groupView, memberView } from './consoleViews';
import {
  acceptInviteSchema,
  declarationsSchema,
  onboardingStepSchema,
} from './schemas/consoleSchemas';

/** A própria conta: aceitar o convite, primeiro acesso (EN3, EN4) e Minha conta (EN6). */
export const ConsoleSelfController = {
  acceptInvite: handlePublic('acceptInvite', 201, (req: Request) =>
    acceptStaffInviteApplicationUseCase(parse(acceptInviteSchema, req.body))
  ),

  me: handleStaff('me', 200, async (actor) => {
    const me = await getConsoleMeApplicationUseCase(actor);
    return {
      member: memberView(me.member, new Date()),
      permissions: me.permissions,
      firstAccessComplete: me.firstAccessComplete,
      onboardingDone: me.onboardingDone,
      onboardingVersions: me.onboardingVersions,
      declaredUsernames: me.declaredUsernames,
      groups: me.groups.map(({ group, ownerName }) => ({ ...groupView(group), ownerName })),
    };
  }),

  completeStep: handleStaff('completeStep', 200, async (actor, req) =>
    memberView(
      await completeStaffOnboardingStepApplicationUseCase(
        actor,
        parse(onboardingStepSchema, req.body)
      ),
      new Date()
    )
  ),

  declare: handleStaff('declare', 200, async (actor, req) => {
    const { usernames } = parse(declarationsSchema, req.body);
    return memberView(await declareStaffAccountsApplicationUseCase(actor, usernames), new Date());
  }),

  revokeSessions: handleStaff('revokeSessions', 204, (actor) =>
    revokeOwnStaffSessionsApplicationUseCase(actor)
  ),
};
