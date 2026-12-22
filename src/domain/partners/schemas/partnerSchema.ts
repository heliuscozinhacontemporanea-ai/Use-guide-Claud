import { z } from 'zod';

// O id vem do código da tela, não de um campo: não há mensagem para a pessoa traduzir.
export const updatePartnerStatusSchema = z.object({
  partnerId: z.string().min(1),
  status: z.enum(['active', 'suspended']),
});

export type UpdatePartnerStatusInput = z.infer<typeof updatePartnerStatusSchema>;
