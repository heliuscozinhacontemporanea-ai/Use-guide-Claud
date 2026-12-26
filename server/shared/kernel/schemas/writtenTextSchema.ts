import { z } from 'zod';
import { SUPPORTED_LOCALES } from '../locale';

/** Texto que o app traduz: o que a pessoa escreveu e o idioma em que estava a tela (AGENTS.md §12.6). */
export const writtenTextSchema = (max: number) =>
  z.object({ locale: z.enum(SUPPORTED_LOCALES), text: z.string().trim().max(max) }).strict();
