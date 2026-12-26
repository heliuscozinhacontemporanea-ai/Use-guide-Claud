import { describe, expect, it } from 'vitest';
import type { PurchaseEmailData } from '../types/emailTypes';
import { renderPurchaseEmail } from './purchaseEmail';
import { renderSignInEmail } from './signInEmail';

const DATA: PurchaseEmailData = {
  code: 'UG-7K4M-9XWR',
  type: 'ticket_order',
  title: 'Luau na Duna',
  startsAt: '2027-01-03T22:00:00.000Z',
  timeZone: 'America/Fortaleza',
  city: 'Jericoacoara',
  place: 'Duna do Pôr do Sol, Jericoacoara',
  quantity: 2,
  lines: [],
  subtotalMinor: 16000,
  discountMinor: 1600,
  promoCode: 'DUNA10',
  serviceFeeMinor: 1440,
  paymentFeeMinor: 191,
  totalMinor: 16031,
  paymentMethod: 'pix',
  cancellation: {
    fullUntil: '2026-12-31T14:00:00.000Z',
    withFeesUntil: '2026-12-31T14:00:00.000Z',
    partial: null,
  },
  seller: { name: 'Duna Eventos Ltda.', cnpj: '12345678000190' },
};
const plain = (value: string) => value.replace(/[\u00a0\u202f]/g, ' ');
const render = (...args: Parameters<typeof renderPurchaseEmail>) => {
  const email = renderPurchaseEmail(...args);
  return { ...email, text: plain(email.text), html: plain(email.html) };
};

describe('e-mail da compra (D56)', () => {
  it('traz o número, a hora do lugar, os valores, o prazo e quem vendeu', () => {
    const { subject, text } = render('purchase_confirmed', DATA, 'pt-BR');
    expect(subject).toBe('Compra confirmada: Luau na Duna');
    for (const part of [
      'Número da compra: UG-7K4M-9XWR',
      '19:00',
      'Jericoacoara',
      '2 ingressos (cupom DUNA10): R$ 144,00',
      'Taxa de serviço: R$ 14,40',
      'Taxa de transação: R$ 1,91',
      'Total pago no Pix: R$ 160,31',
      'Abrir meus ingressos: https://useguide.com.br/?menu=tickets',
      'Cancelamento: tudo de volta até 31 de dez., 11:00.',
      'Vendido por Duna Eventos Ltda., CNPJ 12.345.678/0001-90',
      'O QR Code fica só no app: não o envie a ninguém.',
      'Ajuda: ajuda@useguide.com.br',
    ]) {
      expect(text).toContain(part);
    }
  });

  it('sai no idioma de quem recebe, com a moeda e o plural dele', () => {
    const en = render('purchase_confirmed', { ...DATA, quantity: 1 }, 'en');
    expect(en.text).toContain('1 ticket (promo code DUNA10): R$144.00');
    expect(en.html).toContain('<html lang="en">');
    // Quem lê em outro idioma costuma estar em outro fuso: a cidade diz de onde é a hora.
    expect(en.text).toContain('(Jericoacoara time)');
    const fr = render('purchase_confirmed', DATA, 'fr');
    expect(fr.subject).toBe('Achat confirmé\u00a0: Luau na Duna');
    expect(fr.text).toContain('2 billets (code promo DUNA10) : 144,00 R$');
  });

  it('gratuito: diz Grátis, sem total nem prazo de cancelamento', () => {
    const { text } = render(
      'purchase_confirmed',
      {
        ...DATA,
        subtotalMinor: 0,
        discountMinor: 0,
        serviceFeeMinor: 0,
        totalMinor: 0,
        seller: null,
      },
      'pt-BR'
    );
    expect(text).toContain('2 ingressos: Grátis');
    expect(text).not.toContain('Total pago');
    expect(text).not.toContain('Cancelamento');
    // Fortaleza e Brasília têm a mesma hora: a cidade seria ruído.
    expect(text).not.toContain('hora de');
  });

  it('lugar com outra hora que não a de Brasília: diz de onde é a hora', () => {
    const data = { ...DATA, timeZone: 'America/Manaus', city: 'Manaus' };
    expect(render('purchase_confirmed', data, 'pt-BR').text).toContain('18:00 (hora de Manaus)');
  });

  it('reserva: uma linha por opção, o cupom à parte e o aviso do código de segurança', () => {
    const { text } = render(
      'purchase_confirmed',
      {
        ...DATA,
        type: 'booking',
        lines: [
          { label: 'Adulto', quantity: 2, amountMinor: 24000 },
          { label: null, quantity: 1, amountMinor: 6000 },
        ],
        subtotalMinor: 30000,
        discountMinor: 3000,
        serviceFeeMinor: 0,
        totalMinor: 27000,
        paymentMethod: 'card',
      },
      'pt-BR'
    );
    expect(text).toContain('2 × Adulto: R$ 240,00');
    expect(text).toContain('1 × Luau na Duna: R$ 60,00');
    expect(text).toContain('Cupom DUNA10: -R$ 30,00');
    expect(text).toContain('Total pago no cartão: R$ 270,00');
    expect(text).toContain('O código de segurança fica só no app');
    expect(text).toContain('?menu=bookings');
  });

  it.each([
    [
      'a taxa volta por menos tempo',
      {
        fullUntil: '2027-01-02T22:00:00.000Z',
        withFeesUntil: '2026-12-31T14:00:00.000Z',
        partial: null,
      },
      'o valor dos ingressos de volta até 2 de jan., 19:00. As taxas voltam só até 31 de dez., 11:00.',
    ],
    [
      'só uma parte volta',
      {
        fullUntil: null,
        withFeesUntil: null,
        partial: { percent: 50, until: '2027-01-02T22:00:00.000Z' },
      },
      '50% de volta até 2 de jan., 19:00.',
    ],
    [
      'nada volta',
      { fullUntil: null, withFeesUntil: null, partial: null },
      'o valor desta compra não volta.',
    ],
  ])('prazo de cancelar: %s', (_, cancellation, expected) => {
    expect(render('purchase_confirmed', { ...DATA, cancellation }, 'pt-BR').text).toContain(
      expected
    );
  });

  it('nome cadastrado não injeta HTML nem quebra o assunto', () => {
    const title = '<img src=x onerror=alert(1)>\nBcc: x@example.com';
    const { subject, html } = render(
      'purchase_confirmed',
      { ...DATA, title, place: title },
      'pt-BR'
    );
    expect(subject).not.toContain('\n');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });
});

describe('e-mail de cancelamento', () => {
  const refund = {
    at: '2026-12-28T12:14:00.000Z',
    amountMinor: 15000,
    partial: false,
    dateCanceled: false,
  };

  it('diz quanto volta, para onde e em quanto tempo', () => {
    const { subject, text } = render('purchase_canceled', { ...DATA, refund }, 'pt-BR');
    expect(subject).toBe('Reembolso a caminho: Luau na Duna');
    expect(text).toContain('Cancelada em: 28 de dez., 09:14');
    expect(text).toContain('Valor devolvido: R$ 150,00');
    expect(text).toContain('Volta para: Pix da mesma conta');
    expect(text).not.toContain('Esta data foi cancelada');
  });

  it('data cancelada por quem vende: diz que volta tudo', () => {
    const data = { ...DATA, refund: { ...refund, dateCanceled: true } };
    expect(render('purchase_canceled', data, 'pt-BR').text).toContain(
      'Esta data foi cancelada. Você recebe tudo de volta.'
    );
  });

  it('um ingresso só: o título fala em parte da compra', () => {
    const data = { ...DATA, refund: { ...refund, partial: true }, paymentMethod: 'card' as const };
    const { text } = render('purchase_canceled', data, 'pt-BR');
    expect(text).toContain('Parte da sua compra foi cancelada');
    expect(text).toContain('Aparece na fatura em 5 a 10 dias úteis');
  });

  it('sem valor a devolver, não promete reembolso', () => {
    const data = { ...DATA, refund: { ...refund, amountMinor: 0 } };
    const { subject, text } = render('purchase_canceled', data, 'pt-BR');
    expect(subject).toBe('Compra cancelada: Luau na Duna');
    expect(text).toContain('não há valor a devolver');
    expect(text).not.toContain('Valor devolvido');
  });
});

describe('nova data e reembolso recusado', () => {
  it('nova data: até quando cancelar com tudo de volta', () => {
    const { text } = render(
      'purchase_rescheduled',
      { ...DATA, rescheduleRefundUntil: '2027-01-02T12:00:00.000Z' },
      'pt-BR'
    );
    expect(text).toContain('Seus ingressos já valem para a nova data.');
    expect(text).toContain('Cancele até 2 de jan., 09:00 e receba tudo de volta.');
  });

  it('recusa do banco: pede a chave só no app', () => {
    const refund = { at: DATA.startsAt, amountMinor: 15000, partial: false, dateCanceled: false };
    const { text } = render('refund_refused', { ...DATA, refund }, 'pt-BR');
    expect(text).toContain('R$ 150,00');
    expect(text).toContain('Nunca a pedimos por e-mail, telefone ou mensagem.');
    expect(text).toContain('?menu=purchases');
  });
});

describe('e-mail do código de entrada (AGENTS.md §7.7)', () => {
  it.each(['pt-BR', 'en', 'fr'] as const)('%s: o código, sem nenhum link', (locale) => {
    const { subject, html, text } = renderSignInEmail('481902', locale);
    expect(subject).toContain('481 902');
    expect(text).toContain('481 902');
    expect(html).not.toContain('<a ');
    expect(text).not.toContain('http');
  });
});
