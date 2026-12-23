import type { Response } from 'express';
import { diagnoseSupportCaseApplicationUseCase } from '../../../application/usecases/support/diagnoseSupportCaseApplicationUseCase';
import { openSupportCaseApplicationUseCase } from '../../../application/usecases/support/openSupportCaseApplicationUseCase';
import { returnTicketOnRequestApplicationUseCase } from '../../../application/usecases/support/returnTicketOnRequestApplicationUseCase';
import { BookingDomainError } from '../../../domain/bookings';
import {
  CaseworkError,
  getCaseConversationUseCase,
  listMySupportCasesUseCase,
  writeCaseMessageUseCase,
} from '../../../domain/casework';
import { PaymentDomainError } from '../../../domain/payment';
import { TICKETING_STATUS_BY_CODE, TicketingDomainError } from '../../../domain/ticketing';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';
import { requestLocale } from '../../../infrastructure/http/requestLocale';
import { sendError } from '../../../infrastructure/http/sendError';
import {
  caseMessageSchema,
  caseParamsSchema,
  diagnosisSchema,
  openCaseSchema,
} from './schemas/supportCaseSchemas';
import { conversationView, diagnosisView, supportCaseView } from './supportCaseViews';

class InvalidInput extends Error {}

function parse<T>(
  schema: { safeParse: (value: unknown) => { success: boolean; data?: T } },
  value: unknown
): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success || parsed.data === undefined) throw new InvalidInput();
  return parsed.data;
}

function sendCaseError(res: Response, error: unknown, operation: string): Response {
  if (error instanceof InvalidInput) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
  }
  if (error instanceof CaseworkError)
    return sendError(res, error.status, error.code, error.message);
  if (error instanceof TicketingDomainError) {
    return sendError(res, TICKETING_STATUS_BY_CODE[error.code], error.code, error.message);
  }
  if (error instanceof BookingDomainError || error instanceof PaymentDomainError) {
    return sendError(res, error.statusCode, error.code, error.message);
  }
  console.error(
    { domain: 'casework', operation: `supportCases.${operation}` },
    'Falha no atendimento',
    error instanceof Error ? error.name : 'unknown'
  );
  return sendError(res, 500, 'INTERNAL_ERROR', 'Não foi possível concluir.');
}

function handle<T>(
  operation: string,
  status: number,
  run: (uid: string, req: AuthenticatedRequest) => Promise<T>
) {
  return async (req: AuthenticatedRequest, res: Response): Promise<Response> => {
    const uid = req.user?.uid;
    if (!uid) return sendError(res, 401, 'UNAUTHENTICATED', 'Faça login.');
    try {
      const data = await run(uid, req);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(status).json({ data });
    } catch (error) {
      return sendCaseError(res, error, operation);
    }
  };
}

/** Atendimento no app (D54): a causa antes de escrever, a conversa e a devolução pedida pela equipe. */
export const SupportCaseController = {
  diagnose: handle('diagnose', 200, async (uid, req) =>
    diagnosisView(
      await diagnoseSupportCaseApplicationUseCase(uid, parse(diagnosisSchema, req.body))
    )
  ),

  open: handle('open', 201, async (uid, req) =>
    supportCaseView(
      await openSupportCaseApplicationUseCase(
        uid,
        parse(openCaseSchema, req.body),
        requestLocale(req)
      ),
      uid
    )
  ),

  list: handle('list', 200, async (uid) =>
    (await listMySupportCasesUseCase(uid)).map((item) => supportCaseView(item, uid))
  ),

  conversation: handle('conversation', 200, async (uid, req) =>
    conversationView(
      await getCaseConversationUseCase(parse(caseParamsSchema, req.params).id, uid),
      uid
    )
  ),

  write: handle('write', 201, async (uid, req) => {
    const { id } = parse(caseParamsSchema, req.params);
    const { message } = parse(caseMessageSchema, req.body);
    return conversationView(await writeCaseMessageUseCase(id, uid, message), uid);
  }),

  returnTicket: handle('returnTicket', 200, async (uid, req) =>
    supportCaseView(
      await returnTicketOnRequestApplicationUseCase(uid, parse(caseParamsSchema, req.params).id),
      uid
    )
  ),
};
