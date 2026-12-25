import { z } from 'zod';
import { CASE_MESSAGE_MAX, CASE_NOTE_MAX, CASE_NOTE_MIN } from '../types/casework';

/** Escolha de uma lista fechada; começa vazia: a pessoa escolhe (§7.10 A09). */
export interface DecisionChoice {
  name: string;
  values: readonly string[];
}

export interface CaseDecisionForm {
  choices: Record<string, string | null>;
  note: string;
}

/** Decisão num caso: uma opção de cada grupo e a nota, obrigatória quando explica o que falhou. */
export function caseDecisionSchema(groups: readonly DecisionChoice[], noteRequired: boolean) {
  const choices = Object.fromEntries(
    groups.map(({ name, values }) => [
      name,
      z
        .string()
        .nullable()
        .refine((value) => value !== null && values.includes(value), {
          error: 'validation.required',
        }),
    ])
  );
  const note = z.string().trim().max(CASE_NOTE_MAX, 'casework.form.noteMax');
  return z.object({
    choices: z.object(choices),
    note: noteRequired ? note.min(CASE_NOTE_MIN, 'casework.form.note') : note,
  });
}

export const caseReplySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'casework.form.message')
    .max(CASE_MESSAGE_MAX, 'casework.form.message'),
  after: z.enum(['wait', 'resolve']),
});
export type CaseReplyForm = z.infer<typeof caseReplySchema>;

/** Código da transação do comprovante (EndToEndId), como o servidor confere: E e mais 31 (D56). */
const PIX_TRANSACTION_CODE = /^E[A-Z0-9]{8}\d{12}[A-Za-z0-9]{11}$/;

export const pixPaymentSchema = z.object({
  transactionCode: z.string().trim().regex(PIX_TRANSACTION_CODE, 'casework.pixPay.codeError'),
});
export type PixPaymentForm = z.infer<typeof pixPaymentSchema>;

/** A busca aceita de 2 a 120 caracteres, como o servidor. */
export const consoleSearchSchema = z.object({
  text: z.string().trim().min(2, 'validation.required').max(120, 'validation.required'),
});
export type ConsoleSearchForm = z.infer<typeof consoleSearchSchema>;
