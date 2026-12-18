import { Router } from 'express';
import { rateLimitByIp } from '../../../infrastructure/http/rateLimitByIp';
import { captureRequestOrigin } from '../../../infrastructure/http/requestOrigin';
import { ConsoleAccessController } from './consoleAccessController';
import { rateLimitByStaff } from './consoleHttp';
import { ConsoleSelfController } from './consoleSelfController';
import { ConsoleTeamController } from './consoleTeamController';
import { requireStaff } from './requireStaff';

const HOUR = 60 * 60_000;

/** API do console da equipe (D44, fase 0). Cada rota declara a fase do acesso ou a permissão. */
export const consoleRouter = Router();

// De onde veio cada ação, para a Auditoria (decisão 5 da fase 0b).
consoleRouter.use(captureRequestOrigin);

// Aberta: o token do convite é o segredo. Limite por IP contra varredura (§7.4).
consoleRouter.post(
  '/invites/accept',
  rateLimitByIp('console-invite-accept', 10, 15 * 60_000),
  ConsoleSelfController.acceptInvite
);

consoleRouter.get('/me', requireStaff('session'), ConsoleSelfController.me);
consoleRouter.post(
  '/me/onboarding',
  requireStaff('firstAccess'),
  rateLimitByStaff('console-onboarding', 60, HOUR),
  ConsoleSelfController.completeStep
);
consoleRouter.post(
  '/me/declarations',
  requireStaff('firstAccess'),
  rateLimitByStaff('console-declarations', 20, HOUR),
  ConsoleSelfController.declare
);
consoleRouter.post(
  '/me/sessions/revoke',
  requireStaff('session'),
  rateLimitByStaff('console-sessions', 10, HOUR),
  ConsoleSelfController.revokeSessions
);

// No primeiro acesso: o treinamento de cada papel mostra o que ele pode e para quem passa adiante.
consoleRouter.get('/roles', requireStaff('firstAccess'), ConsoleTeamController.roles);
consoleRouter.get('/members', requireStaff('staff.read'), ConsoleTeamController.members);
consoleRouter.get('/members/:uid', requireStaff('ready'), ConsoleTeamController.member);
consoleRouter.post(
  '/members/:uid/offboard',
  requireStaff('staff.offboard'),
  ConsoleTeamController.offboard
);
consoleRouter.get('/invites', requireStaff('ready'), ConsoleTeamController.invites);
consoleRouter.post(
  '/invites',
  requireStaff('ready'),
  rateLimitByStaff('console-invite', 30, HOUR),
  ConsoleTeamController.invite
);
consoleRouter.post(
  '/invites/:id/revoke',
  requireStaff('ready'),
  ConsoleTeamController.revokeInvite
);

consoleRouter.get('/groups', requireStaff('ready'), ConsoleAccessController.groups);
// Quem pode passar a cuidar dos grupos de quem sai ou perde o papel (D46); o serviço confere quem pede.
consoleRouter.get('/group-owners', requireStaff('ready'), ConsoleAccessController.groupOwners);
consoleRouter.post('/groups', requireStaff('group.manage'), ConsoleAccessController.createGroup);
consoleRouter.get('/groups/:id', requireStaff('ready'), ConsoleAccessController.group);
consoleRouter.patch(
  '/groups/:id',
  requireStaff('group.manage'),
  ConsoleAccessController.updateGroup
);

consoleRouter.get('/grants', requireStaff('ready'), ConsoleAccessController.grants);
consoleRouter.post(
  '/grants',
  requireStaff('grant.request'),
  rateLimitByStaff('console-grant', 60, HOUR),
  ConsoleAccessController.propose
);
consoleRouter.post(
  '/grants/:id/decision',
  requireStaff('grant.approve'),
  ConsoleAccessController.decide
);
consoleRouter.post('/grants/:id/revoke', requireStaff('ready'), ConsoleAccessController.revoke);

// Revisão trimestral (D45): o dono do grupo, o Administrador de acesso e o Responsável.
consoleRouter.get('/review', requireStaff('group.manage'), ConsoleAccessController.review);
consoleRouter.post(
  '/review/:id/keep',
  requireStaff('group.manage'),
  rateLimitByStaff('console-review', 300, HOUR),
  ConsoleAccessController.keep
);

consoleRouter.get('/audit', requireStaff('audit.read.own'), ConsoleTeamController.audit);
