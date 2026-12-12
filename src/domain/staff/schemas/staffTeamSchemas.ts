import { z } from 'zod';
import { SUPPORTED_LOCALES } from '../../../shared/i18n/locale';
import { STAFF_DESTINATIONS } from '../types/staffConsole';

// Mensagens são chaves de tradução do console (AGENTS.md §12.5). As regras repetem as do servidor
// (`consoleSchemas.ts`) só para avisar antes de enviar; quem decide é o servidor.

/** Nota de uma decisão: opcional, só na Auditoria, até 500 caracteres. */
export const STAFF_NOTE_MAX = 500;
const note = z.string().trim().max(STAFF_NOTE_MAX, 'validation.noteMax');

/**
 * Motivo da lista fechada e nota (§7.10 A09). Começa sem motivo: a pessoa escolhe; enviar sem
 * escolher mostra "Preencha este campo".
 */
export function staffDecisionSchema(reasons: readonly string[]) {
  return z.object({
    reason: z
      .string()
      .nullable()
      .refine((reason) => reason !== null && reasons.includes(reason), {
        error: 'validation.required',
      }),
    note,
  });
}

/** O motivo chega validado pelo esquema, um dos `reasons`. */
export interface StaffDecisionForm {
  reason: string | null;
  note: string;
}

/** Propor papel: o grupo diz o papel e o escopo; motivo e nota como numa decisão. */
export function staffProposalSchema(reasons: readonly string[]) {
  return staffDecisionSchema(reasons).extend({
    groupId: z.string().min(1, 'validation.required'),
  });
}

export interface StaffProposalForm extends StaffDecisionForm {
  groupId: string;
}

/** EQ10: convidar para um grupo. */
export const staffInviteFormSchema = z.object({
  workEmail: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .max(254, 'validation.email')
    .email('validation.email'),
  groupId: z.string().min(1, 'validation.required'),
  note,
});
export type StaffInviteForm = z.infer<typeof staffInviteFormSchema>;

/** EQ5b: grupo novo ou editado. Destinos vazios valem para todos; idiomas, pelo menos um. */
export const staffGroupFormSchema = z.object({
  name: z.string().trim().min(2, 'validation.groupName').max(60, 'validation.groupName'),
  roleId: z.string().min(1, 'validation.required'),
  locales: z.array(z.enum(SUPPORTED_LOCALES)).min(1, 'validation.required'),
  destinations: z.array(z.enum(STAFF_DESTINATIONS)),
  ownerUid: z.string().min(1, 'validation.required'),
  validityDays: z.number().int().min(1).max(180),
});
export type StaffGroupForm = z.infer<typeof staffGroupFormSchema>;
