import { z } from 'zod';
import { RECORD_READ_REASONS } from '../../../../application/usecases/support/desk/openPurchaseRecordApplicationUseCase';
import {
  APP_FAILURE_REASONS,
  CASE_CONTACT_CHANNELS,
  CASE_FORWARD_REASONS,
  CASE_MESSAGE_MAX_LENGTH,
  CASE_NOTE_MAX_LENGTH,
  CASE_QUEUES,
  CASE_REOPEN_REASONS,
  CASE_TOPICS,
  CASE_VIEWS,
  DISPUTE_ACCEPT_REASONS,
  DISPUTE_CONCLUSIONS,
  MANUAL_RETURN_REASONS,
  OUTSIDE_REFUND_REASONS,
  PIX_DECLINE_REASONS,
  PIX_KEY_PROBLEMS,
  RETURN_REQUEST_REASONS,
} from '../../../../domain/casework';
import { PIX_TRANSACTION_CODE } from '../../../../domain/payment';

const id = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{1,128}$/);
const note = z.string().trim().max(CASE_NOTE_MAX_LENGTH).default('');
const requiredNote = z.string().trim().min(3).max(CASE_NOTE_MAX_LENGTH);
const purchase = { type: z.enum(['ticket_order', 'booking']), id };

export const consoleSearchSchema = z.object({ text: z.string().trim().min(2).max(120) }).strict();

export const recordOpeningSchema = z
  .object({ ...purchase, reason: z.enum(RECORD_READ_REASONS).optional() })
  .strict();

export const caseContactSchema = z
  .object({
    ...purchase,
    topic: z
      .enum(CASE_TOPICS)
      .extract(['ticket_missing', 'payment', 'refund', 'partner_problem', 'other']),
    channel: z.enum(CASE_CONTACT_CHANNELS),
    note: requiredNote,
  })
  .strict();

export const caseListQuerySchema = z
  .object({
    view: z.enum(CASE_VIEWS).default('mine'),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: z.string().max(500).optional(),
  })
  .strict();

export const caseReplySchema = z
  .object({
    text: z.string().trim().min(1).max(CASE_MESSAGE_MAX_LENGTH),
    thread: z.enum(['requester', 'receiver']).default('requester'),
    after: z.enum(['wait', 'resolve']),
  })
  .strict();

export const caseForwardSchema = z
  .object({ to: z.enum(CASE_QUEUES), reason: z.enum(CASE_FORWARD_REASONS), note })
  .strict();

export const caseReopenSchema = z.object({ reason: z.enum(CASE_REOPEN_REASONS) }).strict();

export const caseReturnRequestSchema = z
  .object({
    position: z.number().int().min(1).max(100),
    hours: z.union([z.literal(12), z.literal(24), z.literal(48)]),
    reason: z.enum(RETURN_REQUEST_REASONS),
  })
  .strict();

export const caseManualReturnSchema = z
  .object({ reason: z.enum(MANUAL_RETURN_REASONS), note })
  .strict();

/** A nota é o que a Operação técnica lê para corrigir (D54, decisão 5): obrigatória. */
export const caseAppFailureRefundSchema = z
  .object({ reason: z.enum(APP_FAILURE_REASONS), note: requiredNote })
  .strict();

export const casePixDecisionSchema = z.discriminatedUnion('approve', [
  z.object({ approve: z.literal(true) }).strict(),
  z.object({ approve: z.literal(false), reason: z.enum(PIX_DECLINE_REASONS), note }).strict(),
]);

export const casePixPaidSchema = z
  .object({ transactionCode: z.string().trim().regex(PIX_TRANSACTION_CODE) })
  .strict();

export const casePixKeyProblemSchema = z.object({ reason: z.enum(PIX_KEY_PROBLEMS) }).strict();

/** O que vai ao banco além do que o sistema juntou; a tela avisa para não pôr dado pessoal. */
export const caseDisputeDefenseSchema = z.object({ addition: note }).strict();

export const caseDisputeAcceptSchema = z
  .object({ reason: z.enum(DISPUTE_ACCEPT_REASONS), note })
  .strict();

export const caseDisputeConclusionSchema = z
  .object({ reason: z.enum(DISPUTE_CONCLUSIONS), note })
  .strict();

export const caseOutsideRefundSchema = z
  .object({ reason: z.enum(OUTSIDE_REFUND_REASONS), note })
  .strict();

export const casePaymentReturnSchema = z.object({ note }).strict();

export const caseIncidentSchema = z.object({ note: requiredNote }).strict();
