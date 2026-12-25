import { z } from 'zod';
import { PIX_KEY_KINDS } from '../types/refundRecovery';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX = 77;
const E164 = /^\+[1-9]\d{7,14}$/;
const RANDOM = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** CPF ou CNPJ, com ou sem pontuação: o Use Guide não recebe como chave (D56). */
const DOCUMENT = /^(\d{3}\.?\d{3}\.?\d{3}-?\d{2}|\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2})$/;

/** Só para avisar cedo: o formato que vale é o do servidor. */
export const refundPixKeySchema = z
  .object({ kind: z.enum(PIX_KEY_KINDS), value: z.string().trim() })
  .superRefine(({ kind, value }, ctx) => {
    const refuse = (key: string) =>
      ctx.addIssue({ code: 'custom', path: ['value'], message: `refundRecovery.sheet.${key}` });
    if (kind !== 'phone' && DOCUMENT.test(value)) return refuse('documentRefused');
    if (kind === 'email' && !(value.length <= EMAIL_MAX && EMAIL.test(value))) {
      return refuse('emailInvalid');
    }
    if (kind === 'phone' && !E164.test(value)) return refuse('phoneInvalid');
    if (kind === 'random' && !RANDOM.test(value)) return refuse('randomInvalid');
  });

export type RefundPixKeyForm = z.infer<typeof refundPixKeySchema>;
