import { Router } from 'express';
import { rateLimitByIp } from '../../../infrastructure/http/rateLimitByIp';
import { captureRequestOrigin } from '../../../infrastructure/http/requestOrigin';
import { ConsoleAccessController } from './consoleAccessController';
import { ConsoleCaseController } from './consoleCaseController';
import { ConsolePaymentCheckController } from './consolePaymentCheckController';
import { ConsolePurchaseStepsController } from './consolePurchaseStepsController';
import { ConsoleRefundRecoveryController } from './consoleRefundRecoveryController';
import { ConsoleDisputeController } from './consoleDisputeController';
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

// Atendimento (D54). Ver, assumir, devolver à fila e passar adiante dependem da fila de cada papel: quem
// confere é o serviço, porque a Operação técnica e o Aprovador financeiro não têm `case.claim`.
consoleRouter.post(
  '/searches',
  requireStaff('record.read'),
  rateLimitByStaff('console-search', 120, HOUR),
  ConsoleCaseController.search
);
consoleRouter.post(
  '/record-openings',
  requireStaff('record.read'),
  rateLimitByStaff('console-record', 120, HOUR),
  ConsoleCaseController.openRecord
);
consoleRouter.get('/cases', requireStaff('ready'), ConsoleCaseController.list);
consoleRouter.post(
  '/cases',
  requireStaff('case.recordContact'),
  rateLimitByStaff('console-contact', 60, HOUR),
  ConsoleCaseController.contact
);
consoleRouter.get('/cases/:id', requireStaff('ready'), ConsoleCaseController.detail);
consoleRouter.post('/cases/:id/claim', requireStaff('ready'), ConsoleCaseController.claim);
consoleRouter.post('/cases/:id/release', requireStaff('ready'), ConsoleCaseController.release);
consoleRouter.post('/cases/:id/forward', requireStaff('ready'), ConsoleCaseController.forward);
consoleRouter.post('/cases/:id/replies', requireStaff('case.reply'), ConsoleCaseController.reply);
consoleRouter.post('/cases/:id/reopen', requireStaff('case.reopen'), ConsoleCaseController.reopen);
consoleRouter.post(
  '/cases/:id/return-requests',
  requireStaff('case.requestInfo'),
  ConsoleCaseController.askReturn
);
consoleRouter.post(
  '/cases/:id/manual-return',
  requireStaff('ticket.returnManually'),
  ConsoleCaseController.returnByTeam
);
consoleRouter.post(
  '/cases/:id/incidents',
  requireStaff('case.decide'),
  ConsoleCaseController.reportFailure
);
consoleRouter.post(
  '/cases/:id/fix',
  requireStaff('incident.manage'),
  ConsoleCaseController.fixIncident
);
consoleRouter.post(
  '/cases/:id/app-failure-refunds',
  requireStaff('refund.decide'),
  rateLimitByStaff('console-refund', 60, HOUR),
  ConsoleCaseController.refundAppFailure
);

// Reembolso recusado (D56): o Analista pede e paga, o Aprovador decide.
consoleRouter.post(
  '/cases/:id/refund-retries',
  requireStaff('refund.retry'),
  rateLimitByStaff('console-refund', 60, HOUR),
  ConsoleRefundRecoveryController.retry
);
consoleRouter.post(
  '/cases/:id/pix-requests',
  requireStaff('refund.retry'),
  ConsoleRefundRecoveryController.requestPix
);
consoleRouter.post(
  '/cases/:id/pix-decisions',
  requireStaff('money.approve'),
  ConsoleRefundRecoveryController.decidePix
);
consoleRouter.post(
  '/cases/:id/pix-key-readings',
  requireStaff('refund.retry'),
  rateLimitByStaff('console-pix-key', 30, HOUR),
  ConsoleRefundRecoveryController.revealKey
);
consoleRouter.post(
  '/cases/:id/pix-key-problems',
  requireStaff('refund.retry'),
  ConsoleRefundRecoveryController.askAnotherKey
);
consoleRouter.post(
  '/cases/:id/pix-payments',
  requireStaff('refund.retry'),
  ConsoleRefundRecoveryController.markPaid
);

// Contestação no banco (D56). Concluir depende da alçada: quem confere é o caso de uso, porque o Aprovador
// financeiro não tem `dispute.evidence`.
consoleRouter.post(
  '/cases/:id/dispute-defenses',
  requireStaff('dispute.evidence'),
  ConsoleDisputeController.defend
);
consoleRouter.post(
  '/cases/:id/dispute-acceptances',
  requireStaff('dispute.evidence'),
  ConsoleDisputeController.accept
);
consoleRouter.post(
  '/cases/:id/dispute-conclusions',
  requireStaff('ready'),
  ConsoleDisputeController.conclude
);

// Conferência com o Stripe (D56). Decidir depende da alçada do Financeiro: quem confere é o caso de uso.
consoleRouter.get(
  '/payment-checks',
  requireStaff('reconciliation.read'),
  ConsolePaymentCheckController.checks
);
consoleRouter.get(
  '/purchase-steps',
  requireStaff('reconciliation.read'),
  ConsolePurchaseStepsController.read
);
consoleRouter.get(
  '/stripe-watch',
  requireStaff('ops.read'),
  ConsolePaymentCheckController.stripeWatch
);
consoleRouter.post(
  '/cases/:id/outside-refund-cancellations',
  requireStaff('ready'),
  ConsolePaymentCheckController.cancelPurchase
);
consoleRouter.post(
  '/cases/:id/outside-refund-coverages',
  requireStaff('ready'),
  ConsolePaymentCheckController.keepPurchase
);
consoleRouter.post(
  '/cases/:id/partner-pix-payments',
  requireStaff('ready'),
  ConsolePaymentCheckController.payPartnerByPix
);
consoleRouter.post(
  '/cases/:id/payment-returns',
  requireStaff('refund.retry'),
  rateLimitByStaff('console-refund', 60, HOUR),
  ConsolePaymentCheckController.returnPayment
);

consoleRouter.get('/audit', requireStaff('audit.read.own'), ConsoleTeamController.audit);
