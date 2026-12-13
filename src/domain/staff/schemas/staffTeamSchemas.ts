import { z } from 'zod';
import { SUPPORTED_LOCALES } from '../../../shared/i18n/locale';
import { STAFF_DESTINATIONS } from '../types/staffConsole';
import { isTemporaryEndValid } from '../utils/staffReviewCycle';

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

/** Acesso sem data de fim ou temporário até um dia ("AAAA-MM-DD"), no convite e na proposta (D45). */
export const STAFF_ACCESS_KINDS = ['permanent', 'temporary'] as const;
export type StaffAccessKind = (typeof STAFF_ACCESS_KINDS)[number];

const access = {
  access: z.enum(STAFF_ACCESS_KINDS),
  endsOn: z.string(),
};

/** O "Até" só vale no acesso temporário: de amanhã até 180 dias, no dia de Brasília. */
function checkAccess(
  value: { access: StaffAccessKind; endsOn: string },
  ctx: z.RefinementCtx,
  now: () => Date
): void {
  if (value.access !== 'temporary') return;
  if (!value.endsOn) {
    ctx.addIssue({ code: 'custom', path: ['endsOn'], message: 'validation.required' });
  } else if (!isTemporaryEndValid(value.endsOn, now())) {
    ctx.addIssue({ code: 'custom', path: ['endsOn'], message: 'validation.endsOn' });
  }
}

/** O "Até" que vai para o servidor; sem data de fim, nada. */
export function staffEndsOn(value: { access: StaffAccessKind; endsOn: string }): {
  endsOn?: string;
} {
  return value.access === 'temporary' ? { endsOn: value.endsOn } : {};
}

/** Propor papel: o grupo diz o papel e o escopo; motivo e nota como numa decisão. */
export function staffProposalSchema(
  reasons: readonly string[],
  now: () => Date = () => new Date()
) {
  return staffDecisionSchema(reasons)
    .extend({ groupId: z.string().min(1, 'validation.required'), ...access })
    .superRefine((value, ctx) => checkAccess(value, ctx, now));
}

export interface StaffProposalForm extends StaffDecisionForm {
  groupId: string;
  access: StaffAccessKind;
  endsOn: string;
}

/** EQ10: convidar para um grupo. */
export function staffInviteFormSchema(now: () => Date = () => new Date()) {
  return z
    .object({
      workEmail: z
        .string()
        .trim()
        .min(1, 'validation.required')
        .max(254, 'validation.email')
        .email('validation.email'),
      groupId: z.string().min(1, 'validation.required'),
      note,
      ...access,
    })
    .superRefine((value, ctx) => checkAccess(value, ctx, now));
}
export type StaffInviteForm = z.infer<ReturnType<typeof staffInviteFormSchema>>;

/** EQ5b: grupo novo ou editado. Destinos vazios valem para todos; idiomas, pelo menos um. */
export const staffGroupFormSchema = z.object({
  name: z.string().trim().min(2, 'validation.groupName').max(60, 'validation.groupName'),
  roleId: z.string().min(1, 'validation.required'),
  locales: z.array(z.enum(SUPPORTED_LOCALES)).min(1, 'validation.required'),
  destinations: z.array(z.enum(STAFF_DESTINATIONS)),
  ownerUid: z.string().min(1, 'validation.required'),
});
export type StaffGroupForm = z.infer<typeof staffGroupFormSchema>;
