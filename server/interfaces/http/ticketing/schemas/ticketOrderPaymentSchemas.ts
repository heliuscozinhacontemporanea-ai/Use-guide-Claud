import { z } from 'zod';

export const confirmPaymentReturnSchema = z
  .object({
    paymentIntentId: z.string().trim().min(1).max(255),
  })
  .strict();

export const requestTicketRefundSchema = z
  .object({
    reason: z.string().trim().min(1).max(500),
    ticketId: z.string().trim().min(1).optional(),
    idempotencyKey: z.string().trim().min(1).max(150),
  })
  .strict();
