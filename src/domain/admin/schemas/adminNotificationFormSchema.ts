import { z } from 'zod';

/** As mensagens são chaves de tradução (AGENTS.md §12.5). */
export const adminNotificationFormSchema = z
  .object({
    recipientMode: z.enum(['single', 'multiple', 'all']),
    selectedPartnerIds: z.array(z.string().trim().min(1)),
    title: z.string().trim().min(1, 'adminPanel.notices.errors.title').max(100),
    message: z.string().trim().min(1, 'adminPanel.notices.errors.message').max(500),
  })
  .superRefine((data, ctx) => {
    if (data.recipientMode !== 'all' && data.selectedPartnerIds.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['selectedPartnerIds'],
        message: 'adminPanel.notices.errors.partners',
      });
    }
  });

export type AdminNotificationFormValues = z.infer<typeof adminNotificationFormSchema>;
