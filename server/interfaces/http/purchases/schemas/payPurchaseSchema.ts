import { z } from 'zod';

/** "Pagar" de um pedido de ingresso ou de uma reserva (D57): o valor é refeito no servidor. */
export const payPurchaseSchema = z
  .object({
    method: z.discriminatedUnion('type', [
      z.object({ type: z.literal('pix') }).strict(),
      z
        .object({
          type: z.literal('card'),
          confirmationTokenId: z.string().regex(/^ctoken_[A-Za-z0-9_]{1,200}$/),
        })
        .strict(),
    ]),
    // O total que a pessoa viu: acima dele, nada é cobrado sem perguntar de novo.
    acceptedTotalMinor: z.number().int().positive().max(100_000_000),
    // Uma por toque em "Pagar" (AGENTS.md §8.5 e §10.1).
    attemptKey: z.string().regex(/^[A-Za-z0-9-]{8,64}$/),
  })
  .strict();
