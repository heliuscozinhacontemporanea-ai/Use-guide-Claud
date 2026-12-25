import { z } from 'zod';
import { SUPPORTED_LOCALES } from '../../../../shared/kernel/locale';

export const createTicketOrderSchema = z
  .object({
    occurrenceId: z.string().trim().min(1),
    items: z
      .array(
        z
          .object({
            ticketTypeId: z.string().trim().min(1),
            quantity: z.number().int().positive().max(50),
            holders: z
              .array(
                z
                  .object({
                    name: z.string().trim().min(1).max(120),
                  })
                  .strict()
              )
              .optional(),
          })
          .strict()
      )
      .min(1),
    buyer: z
      .object({
        name: z.string().trim().min(1).max(120),
      })
      .strict(),
    promoCode: z.string().trim().max(80).optional(),
    promoterCode: z.string().trim().max(80).optional(),
    idempotencyKey: z.string().trim().min(1).max(150),
    acceptedTermsVersion: z.string().trim().min(1).max(40),
    locale: z.enum(SUPPORTED_LOCALES),
  })
  .strict();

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
