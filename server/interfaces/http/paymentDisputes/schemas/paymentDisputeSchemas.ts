import { z } from 'zod';

/** De que lado da venda a pessoa está: quem comprou ou quem vendeu. */
export const PaymentDisputeListSchema = z.object({ role: z.enum(['buyer', 'seller']) }).strict();
