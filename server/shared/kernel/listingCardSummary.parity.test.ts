import { describe, expect, it } from 'vitest';
import { CARD_PRICE_UNITS as FRONTEND_UNITS } from '../../../src/domain/guide/types/cardSummary';
import { CARD_PRICE_UNITS as BACKEND_UNITS } from './listingCardSummary';

describe('paridade do resumo do cartão frontend × backend (D37 item 10)', () => {
  it('mesmas unidades de preço', () => {
    expect(FRONTEND_UNITS).toEqual(BACKEND_UNITS);
  });
});
