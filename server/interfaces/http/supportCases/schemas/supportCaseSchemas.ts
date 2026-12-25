import { z } from 'zod';
import { CASE_MESSAGE_MAX_LENGTH, CASE_TOPICS } from '../../../../domain/casework';

// Id do Firestore: a barra viraria caminho de outro documento.
const id = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{1,128}$/);
const message = z.string().trim().min(1).max(CASE_MESSAGE_MAX_LENGTH);

/** Os assuntos que uma pessoa escolhe; os outros são abertos pelo app ou pela equipe. */
const topic = z
  .enum(CASE_TOPICS)
  .extract(['ticket_missing', 'payment', 'refund', 'partner_problem', 'other', 'payout']);
const purchase = {
  type: z.enum(['ticket_order', 'booking']),
  id,
  topic,
  position: z.number().int().min(1).max(100).optional(),
};

export const diagnosisSchema = z.object(purchase).strict();
export const openCaseSchema = z.object({ ...purchase, message }).strict();
export const caseMessageSchema = z.object({ message }).strict();
export const caseParamsSchema = z.object({ id }).strict();
