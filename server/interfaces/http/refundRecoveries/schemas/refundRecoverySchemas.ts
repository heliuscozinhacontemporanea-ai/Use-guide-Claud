import { z } from 'zod';

/** Mesma lista fechada de `PIX_KEY_KINDS` (sem CPF nem CNPJ, D56); o teste do controller confere. */
export const PIX_KEY_KIND_VALUES = ['email', 'phone', 'random'] as const;

export const RefundRecoveryParamsSchema = z
  .object({ id: z.string().regex(/^rr_[\w-]{1,200}$/) })
  .strict();

/** O formato de cada tipo é regra do domínio, que responde `PIX_KEY_INVALID`. */
export const RefundPixKeySchema = z
  .object({ kind: z.enum(PIX_KEY_KIND_VALUES), value: z.string().trim().min(1).max(100) })
  .strict();
