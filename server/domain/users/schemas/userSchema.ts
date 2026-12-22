import { z } from 'zod';
import { SUPPORTED_LOCALES } from '../../../shared/kernel/locale';
import { E164_MESSAGE, E164_PATTERN } from '../../../shared/kernel/phone';

export const updateUserProfileSchema = z
  .object({
    firstName: z
      .string()
      .min(1, 'Nome é obrigatório')
      .max(50, 'Nome deve ter no máximo 50 caracteres'),
    lastName: z
      .string()
      .min(1, 'Sobrenome é obrigatório')
      .max(50, 'Sobrenome deve ter no máximo 50 caracteres'),
    // Vazio para quem entra só com Google e ainda não informou o telefone.
    phone: z
      .string()
      .refine((phone) => phone === '' || E164_PATTERN.test(phone), E164_MESSAGE)
      .optional()
      .default(''),
    // Só no nascimento da conta (cadastro por e-mail ou primeiro login com Google), D35 1b. A versão e
    // a data são do servidor.
    acceptedUseTerms: z.literal(true).optional(),
  })
  .strict();

/** Idioma escolhido pela pessoa; vale em todos os aparelhos e nos e-mails (decisão D10, AGENTS.md §12.5). */
export const updateUserPreferencesSchema = z
  .object({
    preferredLocale: z.enum(SUPPORTED_LOCALES),
  })
  .strict();

const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PROFILE_PHOTO_BASE64_LENGTH = Math.ceil(MAX_PROFILE_PHOTO_BYTES / 3) * 4 + 256;

export const uploadUserPhotoSchema = z
  .object({
    photoBase64: z
      .string()
      .min(1, 'Imagem é obrigatória')
      .max(MAX_PROFILE_PHOTO_BASE64_LENGTH, 'Imagem excede o tamanho máximo permitido'),
  })
  .strict();

export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;
export type UpdateUserPreferencesInput = z.infer<typeof updateUserPreferencesSchema>;
export type UploadUserPhotoInput = z.infer<typeof uploadUserPhotoSchema>;
