import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { PurchaseCheckout } from '../../../shared/utils/purchaseCheckout';
import { purchaseCheckout } from '../../../test/purchaseCheckout';
import { PurchaseSummaryCard } from './PurchaseSummaryCard';
import { PurchaseTerms } from './PurchaseTerms';

const BOOKING: Partial<PurchaseCheckout> = {
  title: 'Passeio de buggy',
  startsAt: '2027-01-09T11:00:00.000Z',
  endsAt: '2027-01-09T15:00:00.000Z',
  unit: 'person',
  quantity: 3,
  lines: [
    { label: { 'pt-BR': 'Adulto', fr: 'Adulte' }, quantity: 2, unitAmountMinor: 12000 },
    { label: null, quantity: 1, unitAmountMinor: 6000 },
  ],
  subtotalMinor: 30000,
  discountMinor: 0,
  serviceFeeMinor: 0,
  totalMinor: 30000,
};
const QUOTE = { transactionFeeMinor: 191, totalMinor: 16031 };
/** Os espaços de `Intl` (moeda e hora) variam; o que importa é o texto. */
const textOf = (container: HTMLElement) => (container.textContent ?? '').replace(/\s/g, ' ');
const summary = (over: Partial<PurchaseCheckout> = {}, method: 'pix' | 'card' = 'pix') => {
  const checkout = purchaseCheckout(over);
  const quote = checkout.quotes?.[method] ?? QUOTE;
  return textOf(
    render(<PurchaseSummaryCard checkout={checkout} method={method} quote={quote} />).container
  );
};
const terms = (over: Partial<PurchaseCheckout> = {}) =>
  textOf(render(<PurchaseTerms checkout={purchaseCheckout(over)} />).container);

describe('resumo da compra em "Pagar" (D56)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });
  afterEach(() => i18n.changeLanguage('pt-BR'));

  it('ingressos: valor com o cupom, as duas taxas e o total da forma escolhida', () => {
    const text = summary();
    expect(screen.getByRole('heading', { name: 'Luau na Duna' })).toBeTruthy();
    expect(text).toMatch(/Dom\., 3 de jan\. · 19:00.* · 2 ingressos/);
    expect(text).toContain('2 ingressosR$ 144,00');
    expect(text).toContain('Taxa de serviçoR$ 14,40');
    expect(text).toContain('Taxa de transação no PixR$ 1,91');
    expect(text).toContain('TotalR$ 160,31');
    const card = summary({}, 'card');
    expect(card).toContain('Taxa de transação no cartãoR$ 6,99');
    expect(card).toContain('TotalR$ 165,39');
  });

  it('reserva: cada opção, a hora de voltar e o cupom com o sinal de menos', () => {
    const text = summary({ ...BOOKING, discountMinor: 3000, totalMinor: 27000 });
    expect(text).toMatch(/Sáb\., 9 de jan\. · 08:00 – 12:00.* · 3 pessoas/);
    expect(text).toContain('2 × AdultoR$ 240,00');
    expect(text).toContain('1 pessoaR$ 60,00');
    expect(text).toContain('Cupom− R$ 30,00');
    expect(text).not.toContain('Taxa de serviço');
  });

  it('cancelamento: a data desta compra, no fuso do lugar, e quem vende com o CNPJ', () => {
    const text = terms();
    expect(text).toContain('Cancele até 31 de dez., 11:00 e receba tudo de volta');
    expect(text).toContain('Vendido por Duna Eventos Ltda.');
    expect(text).toContain('CNPJ 12.345.678/0001-90');
  });

  it.each([
    [
      'as taxas voltam por menos tempo',
      { fullUntil: '2026-12-31T14:00:00.000Z', withFeesUntil: '2026-12-26T14:00:00.000Z' },
      ['receba o valor dos ingressos de volta', 'As taxas voltam só até 26 de dez., 11:00.'],
    ],
    [
      'o prazo das taxas já passou',
      { fullUntil: '2026-12-31T14:00:00.000Z', withFeesUntil: null },
      ['receba o valor dos ingressos de volta', 'As taxas não voltam.'],
    ],
    [
      'depois do prazo volta uma parte',
      {
        fullUntil: '2026-12-31T14:00:00.000Z',
        withFeesUntil: '2026-12-31T14:00:00.000Z',
        partial: { percent: 50, until: '2027-01-02T22:00:00.000Z' },
      },
      ['receba tudo de volta', 'Depois, 50% até 2 de jan., 19:00.'],
    ],
    [
      'já só volta uma parte',
      {
        fullUntil: null,
        withFeesUntil: null,
        partial: { percent: 50, until: '2027-01-02T22:00:00.000Z' },
      },
      ['Cancele até 2 de jan., 19:00 e receba 50% de volta', 'As taxas não voltam.'],
    ],
    [
      'não volta mais nada',
      { fullUntil: null, withFeesUntil: null },
      ['Se você cancelar esta compra, o valor não volta.'],
    ],
  ])('cancelamento: %s', (_name, cancellation, expected) => {
    const text = terms({ cancellation: { partial: null, ...cancellation } });
    for (const part of expected) expect(text).toContain(part);
  });

  it('sem os dados de quem vende, não inventa nada', () => {
    expect(terms({ seller: null })).not.toMatch(/Vendido por|CNPJ/);
  });

  it('em francês, a opção, as datas e o vendedor seguem o idioma', async () => {
    await i18n.changeLanguage('fr');
    expect(summary(BOOKING)).toContain('2 × Adulte');
    const text = terms();
    expect(text).toContain('Annulez jusqu’au 31 déc.');
    expect(text).toContain('Vendu par Duna Eventos Ltda.');
  });
});
