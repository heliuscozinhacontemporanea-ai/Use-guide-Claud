import { z } from 'zod';

/** As mensagens são chaves de tradução (AGENTS.md §12.5). A máscara do preço só deixa dígitos. */
export const adminPlanFormSchema = z.object({
  name: z.string().trim().min(1, 'adminPanel.plans.errors.name').max(200),
  price: z.string().trim().min(1, 'adminPanel.plans.errors.price'),
  period: z.string().trim().min(1, 'adminPanel.plans.errors.period').max(50),
  description: z.string().trim().max(300),
  isActive: z.boolean(),
});

export type AdminPlanFormValues = z.infer<typeof adminPlanFormSchema>;
