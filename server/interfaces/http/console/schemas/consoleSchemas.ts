import { z } from 'zod';
import { AUDIT_AREAS } from '../../../../domain/audit';
import {
  GRANT_APPROVAL_REASONS,
  GRANT_PROPOSAL_REASONS,
  GRANT_REJECTION_REASONS,
  GRANT_REVOCATION_REASONS,
  GROUP_HANDOVER_MAX,
  INVITE_REVOCATION_REASONS,
  OFFBOARDING_REASONS,
  STAFF_DECLARED_ACCOUNTS_MAX,
  STAFF_DISPLAY_NAME_MAX,
  STAFF_DISPLAY_NAME_PATTERN,
  STAFF_ROLE_IDS,
} from '../../../../domain/staff';
import { SUPPORTED_LOCALES } from '../../../../shared/kernel/locale';

// Ids do Firestore e uids do Identity Platform. A barra viraria caminho de outro documento; o `:` é do
// alvo composto da Auditoria (`uid:papel`, `grupo:uid`).
const id = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_:-]{1,128}$/);
/** Quem passa a cuidar de cada grupo de quem sai ou perde o papel (D46): id do grupo → uid. */
const newOwners = z
  .record(id, id)
  .refine((choices) => Object.keys(choices).length <= GROUP_HANDOVER_MAX)
  .default({});
const note = z.string().trim().max(500).optional();
const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9-]{1,64}$/);
const version = z.number().int().positive();
/** Último dia do acesso temporário, no calendário de Brasília; o serviço confere o intervalo (D45). */
const endsOn = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional();

export const acceptInviteSchema = z
  .object({
    token: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{32,128}$/),
    // Primeiro nome e inicial (proposta seção 8.4).
    displayName: z
      .string()
      .trim()
      .min(2)
      .max(STAFF_DISPLAY_NAME_MAX)
      .regex(STAFF_DISPLAY_NAME_PATTERN),
  })
  .strict();

export const onboardingStepSchema = z.discriminatedUnion('step', [
  z.object({ step: z.literal('confidentiality'), version }).strict(),
  z.object({ step: z.literal('lgpdTraining'), version }).strict(),
  z.object({ step: z.literal('roleTraining'), version, roleId: z.enum(STAFF_ROLE_IDS) }).strict(),
]);

export const declarationsSchema = z
  .object({
    usernames: z.array(z.string().trim().min(1).max(31)).max(STAFF_DECLARED_ACCOUNTS_MAX),
  })
  .strict();

export const uidParamsSchema = z.object({ uid: id }).strict();
export const idParamsSchema = z.object({ id }).strict();

export const memberListQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: z.string().max(500).optional(),
    status: z.enum(['onboarding', 'active', 'offboarded']).optional(),
  })
  .strict();

export const offboardSchema = z
  .object({ reason: z.enum(OFFBOARDING_REASONS), note, newOwners })
  .strict();

/** De quem são os grupos a passar: quem sai, quem perde o papel ou nenhum (escolher quem cuida). */
export const groupOwnersQuerySchema = z
  .object({ uid: id.optional(), grantId: id.optional() })
  .strict()
  .refine((query) => !(query.uid && query.grantId));

export const inviteCreateSchema = z
  .object({ workEmail: z.string().trim().email().max(254), groupId: id, endsOn, note })
  .strict();

export const inviteListQuerySchema = z
  .object({ status: z.enum(['pending', 'accepted', 'revoked']).default('pending') })
  .strict();

export const inviteRevokeSchema = z
  .object({ reason: z.enum(INVITE_REVOCATION_REASONS), note })
  .strict();

const scopeSchema = z
  .object({
    queues: z.array(slug).max(20),
    locales: z.array(z.enum(SUPPORTED_LOCALES)).max(SUPPORTED_LOCALES.length),
    destinations: z.array(slug).max(20),
  })
  .strict();

const groupName = z.string().trim().min(2).max(60);

export const groupCreateSchema = z
  .object({
    name: groupName,
    roleId: z.enum(STAFF_ROLE_IDS),
    scope: scopeSchema,
    ownerUid: id,
  })
  .strict();

export const groupUpdateSchema = z
  .object({
    name: groupName.optional(),
    scope: scopeSchema.optional(),
    ownerUid: id.optional(),
  })
  .strict()
  .refine((patch) => Object.keys(patch).length > 0);

export const grantProposeSchema = z
  .object({ uid: id, groupId: id, reason: z.enum(GRANT_PROPOSAL_REASONS), endsOn, note })
  .strict();

export const grantDecisionSchema = z.discriminatedUnion('approve', [
  z.object({ approve: z.literal(true), reason: z.enum(GRANT_APPROVAL_REASONS), note }).strict(),
  z.object({ approve: z.literal(false), reason: z.enum(GRANT_REJECTION_REASONS), note }).strict(),
]);

/** `inReview`: a tela foi "Tirar" da revisão; só muda a marca da troca de dono na Auditoria. */
export const grantRevokeSchema = z
  .object({
    reason: z.enum(GRANT_REVOCATION_REASONS),
    note,
    newOwners,
    inReview: z.boolean().optional(),
  })
  .strict();

/** Um filtro por vez: cada um tem o próprio índice (firestore.indexes.json). */
export const grantListQuerySchema = z
  .object({
    status: z.enum(['pending', 'active', 'rejected', 'revoked', 'expired']).optional(),
    uid: id.optional(),
    groupId: id.optional(),
  })
  .strict()
  .refine((query) => Object.values(query).filter(Boolean).length === 1);

export const auditQuerySchema = z
  .object({
    scope: z.enum(['own', 'area', 'all']).default('own'),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: z.string().max(500).optional(),
    area: z.enum(AUDIT_AREAS).optional(),
    actorUid: id.optional(),
    targetType: z.enum(['staffMember', 'staffInvite', 'staffGroup', 'staffGrant']).optional(),
    targetId: id.optional(),
  })
  .strict()
  .superRefine((query, ctx) => {
    const filters = [query.area, query.actorUid, query.targetType].filter(Boolean).length;
    const targetPair = Boolean(query.targetType) === Boolean(query.targetId);
    const allowed =
      query.scope === 'all'
        ? filters <= 1
        : !query.actorUid && !query.targetType && (query.scope === 'area' || !query.area);
    if (!targetPair || !allowed) ctx.addIssue({ code: 'custom', message: 'filtro inválido' });
  });

/** Período de "Compras por etapa", em dias (D57). */
export const purchaseStepsQuerySchema = z.object({
  days: z.enum(['7', '30', '90']).transform(Number),
});
