import { z } from 'zod';
import { SUPPORTED_LOCALES } from '../../../../shared/kernel/locale';

const email = z.string().trim().toLowerCase().max(254).email();

export const requestSignInCodeSchema = z
  .object({ email, locale: z.enum(SUPPORTED_LOCALES) })
  .strict();

export const confirmSignInCodeSchema = z
  .object({
    email,
    code: z.string().regex(/^\d{6}$/),
    deviceToken: z.string().regex(/^[\w-]{43}$/),
  })
  .strict();
