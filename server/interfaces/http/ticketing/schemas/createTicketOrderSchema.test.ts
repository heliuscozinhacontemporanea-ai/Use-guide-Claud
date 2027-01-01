import { describe, expect, it } from 'vitest';
import { createTicketOrderSchema as schema } from './ticketOrderPaymentSchemas';

const VALID = {
  occurrenceId: 'occ_1',
  items: [{ ticketTypeId: 'tt_1', quantity: 1, holders: [{ name: 'Ana Souza' }] }],
  buyer: { name: 'Ana Souza' },
  idempotencyKey: 'chave-1',
  acceptedTermsVersion: 'v1',
  locale: 'fr',
};

describe('compra de ingressos sem e-mail (D54, B131)', () => {
  it('aceita só o nome do comprador e dos titulares', () => {
    expect(schema.safeParse(VALID).success).toBe(true);
  });

  it.each([
    ['e-mail do comprador', { buyer: { name: 'Ana', email: 'x@example.com' } }],
    [
      'e-mail do titular',
      {
        items: [
          { ticketTypeId: 'tt_1', quantity: 1, holders: [{ name: 'Ana', email: 'x@example.com' }] },
        ],
      },
    ],
    ['número escolhido pelo cliente', { code: 'UG-7K4M-9XWR' }],
    ['nome vazio', { buyer: { name: '  ' } }],
    ['idioma fora da lista', { locale: 'es' }],
  ])('recusa %s', (_, change) => {
    expect(schema.safeParse({ ...VALID, ...change }).success).toBe(false);
  });
});
