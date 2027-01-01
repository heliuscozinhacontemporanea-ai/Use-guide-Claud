import type { Request, Response } from 'express';
import { dispatchPurchaseEmailsApplicationUseCase } from '../../../application/usecases/emails/dispatchPurchaseEmailsApplicationUseCase';
import { dispatchPushNotificationsApplicationUseCase } from '../../../application/usecases/notifications/dispatchPushNotificationsApplicationUseCase';
import { sendPartnerDayRemindersApplicationUseCase } from '../../../application/usecases/notifications/sendPartnerDayRemindersApplicationUseCase';
import { sendServiceRemindersApplicationUseCase } from '../../../application/usecases/notifications/sendServiceRemindersApplicationUseCase';
import { enqueueDailySalesDigestUseCase } from '../../../domain/notifications';
import { currentLogContext } from '../../../infrastructure/logging/structuredLog';

function fail(res: Response, operation: string, error: unknown): Response {
  console.error({ domain: 'notifications', operation: `internalJobs.${operation}` }, 'falhou', {
    name: error instanceof Error ? error.name : 'UnknownError',
  });
  const requestId = currentLogContext()?.requestId;
  // 500 de propósito: o Scheduler registra a falha e a próxima rodada tenta de novo.
  return res.status(500).json({
    error: {
      code: 'PUSH_JOB_FAILED',
      message: 'Falha ao enviar notificações.',
      ...(requestId ? { requestId } : {}),
    },
  });
}

/**
 * Jobs das notificações (Cloud Scheduler, `X-Internal-Job-Key`): filas do push e dos e-mails da compra
 * (D56), lembretes do comprador e avisos do dia do parceiro (D41) e resumo das 20h.
 */
export class InternalNotificationsController {
  static async dispatch(_req: Request, res: Response): Promise<Response> {
    try {
      const push = await dispatchPushNotificationsApplicationUseCase();
      const emails = await dispatchPurchaseEmailsApplicationUseCase();
      return res.status(200).json({ data: { ...push, emails } });
    } catch (error) {
      return fail(res, 'dispatch', error);
    }
  }

  static async dailyDigest(_req: Request, res: Response): Promise<Response> {
    try {
      return res.status(200).json({ data: { queued: await enqueueDailySalesDigestUseCase() } });
    } catch (error) {
      return fail(res, 'dailyDigest', error);
    }
  }

  static async reminders(_req: Request, res: Response): Promise<Response> {
    try {
      const buyers = await sendServiceRemindersApplicationUseCase();
      const partners = await sendPartnerDayRemindersApplicationUseCase();
      return res.status(200).json({ data: { ...buyers, partners } });
    } catch (error) {
      return fail(res, 'reminders', error);
    }
  }
}
