import { describe, expect, it } from 'vitest';
import { payPurchaseSchema } from './payPurchaseSchema';

const PIX = { method: { type: 'pix' }, acceptedTotalMinor: 22265, attemptKey: 'toque-0001' };
const CARD = { ...PIX, method: { type: 'card', confirmationTokenId: 'ctoken_1NnQUf2eZvKYlo2C' } };
const ok = (value: unknown) => payPurchaseSchema.safeParse(value).success;

describe('payPurchaseSchema (D57)', () => {
  it('aceita Pix e cartão com o código do Stripe', () => {
    expect(ok(PIX)).toBe(true);
    expect(ok(CARD)).toBe(true);
  });

  it('recusa forma desconhecida, dado de cartão e campo a mais', () => {
    expect(ok({ ...PIX, method: { type: 'boleto' } })).toBe(false);
    expect(ok({ ...PIX, method: { type: 'card' } })).toBe(false);
    expect(ok({ ...CARD, method: { ...CARD.method, number: '4242424242424242' } })).toBe(false);
    expect(ok({ ...CARD, method: { type: 'card', confirmationTokenId: 'pm_1' } })).toBe(false);
    expect(ok({ ...PIX, amountMinor: 1 })).toBe(false);
    expect(ok({ ...PIX, foreignCard: false })).toBe(false);
  });

  it('o total aceito é em centavos inteiros e positivos; a chave do toque é obrigatória', () => {
    expect(ok({ ...PIX, acceptedTotalMinor: 222.65 })).toBe(false);
    expect(ok({ ...PIX, acceptedTotalMinor: 0 })).toBe(false);
    expect(ok({ ...PIX, acceptedTotalMinor: '22265' })).toBe(false);
    expect(ok({ ...PIX, attemptKey: undefined })).toBe(false);
    expect(ok({ ...PIX, attemptKey: 'a b/../c' })).toBe(false);
  });
});
