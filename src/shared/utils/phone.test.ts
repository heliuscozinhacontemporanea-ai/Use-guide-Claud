import { describe, expect, it } from 'vitest';
import {
  formatNationalNumber,
  formatPhoneForDisplay,
  isIncompleteNationalNumber,
  nationalDigitsLimit,
  splitE164,
  toE164,
  whatsAppUrl,
} from './phone';

describe('telefone em E.164', () => {
  it('monta E.164 a partir do DDI e do número com máscara', () => {
    expect(toE164('+55', '(88) 99999-9999')).toBe('+5588999999999');
    expect(toE164('+351', '912 345 678')).toBe('+351912345678');
    expect(toE164('+55', '')).toBeUndefined();
    expect(toE164('+55', '123')).toBeUndefined();
  });

  it('separa DDI e número para a edição, preferindo o DDI mais longo conhecido', () => {
    expect(splitE164('+5588999999999')).toEqual({ ddi: '+55', nationalNumber: '88999999999' });
    expect(splitE164('+351912345678')).toEqual({ ddi: '+351', nationalNumber: '912345678' });
    expect(splitE164(undefined)).toEqual({ ddi: '+55', nationalNumber: '' });
  });

  it('link do WhatsApp só para telefone válido', () => {
    expect(whatsAppUrl('+5588999999999')).toBe('https://wa.me/5588999999999');
    expect(whatsAppUrl('+5588999999999', 'Olá!')).toBe(
      'https://wa.me/5588999999999?text=Ol%C3%A1!'
    );
    expect(whatsAppUrl('(88) 99999-9999')).toBeNull();
    expect(whatsAppUrl(undefined)).toBeNull();
  });

  it('exibe o telefone com DDI e, no Brasil, com a máscara do número', () => {
    expect(formatPhoneForDisplay('+5588999990000')).toBe('+55 (88) 99999-0000');
    expect(formatPhoneForDisplay('+558833334444')).toBe('+55 (88) 3333-4444');
    expect(formatPhoneForDisplay('+351912345678')).toBe('+351 912345678');
    expect(formatPhoneForDisplay(undefined)).toBe('');
    expect(formatPhoneForDisplay('88999990000')).toBe('');
  });

  it('o número salvo abre no campo com a mesma máscara da digitação', () => {
    expect(formatNationalNumber('+55', '88999990000')).toBe('(88) 99999-0000');
    expect(formatNationalNumber('+55', '8833334444')).toBe('(88) 3333-4444');
    expect(formatNationalNumber('+351', '912345678')).toBe('912345678');
  });

  it('a máscara brasileira acompanha a digitação', () => {
    expect(formatNationalNumber('+55', '88')).toBe('88');
    expect(formatNationalNumber('+55', '889')).toBe('(88) 9');
    expect(formatNationalNumber('+55', '889999')).toBe('(88) 9999');
    expect(formatNationalNumber('+55', '8899999')).toBe('(88) 9999-9');
    expect(formatNationalNumber('+55', '(88) 9999-9')).toBe('(88) 9999-9');
    expect(formatNationalNumber('+55', '889999900001')).toBe('889999900001');
    expect(formatNationalNumber('+351', '912 345')).toBe('912345');
  });

  it('limita os dígitos do número ao que cabe no país e no E.164', () => {
    expect(nationalDigitsLimit('+55')).toBe(11);
    expect(nationalDigitsLimit('+1')).toBe(14);
    expect(nationalDigitsLimit('+351')).toBe(12);
  });

  it('número incompleto: no Brasil, menos que um celular; fora, o que não forma um E.164', () => {
    expect(isIncompleteNationalNumber('+55', '')).toBe(false);
    expect(isIncompleteNationalNumber('+55', '(88) 9999-0000')).toBe(true);
    expect(isIncompleteNationalNumber('+55', '(88) 99999-0000')).toBe(false);
    expect(isIncompleteNationalNumber('+351', '')).toBe(false);
    expect(isIncompleteNationalNumber('+351', '9123')).toBe(true);
    expect(isIncompleteNationalNumber('+351', '912345678')).toBe(false);
    expect(isIncompleteNationalNumber('', '912345678')).toBe(true);
  });
});
