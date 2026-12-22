import { COUNTRY_CODES } from '../constants/countryCodes';

// Telefone é gravado em E.164 (AGENTS.md §12.4); o link do WhatsApp é montado na exibição.
export const E164_PATTERN = /^\+[1-9]\d{7,14}$/;
const DEFAULT_DDI = '+55';

/** DDI + número digitado (com ou sem máscara) → E.164; `undefined` se vazio ou inválido. */
export function toE164(ddi: string, nationalNumber: string): string | undefined {
  const ddiDigits = ddi.replace(/\D/g, '');
  const numberDigits = nationalNumber.replace(/\D/g, '');
  if (!ddiDigits || !numberDigits) return undefined;
  const e164 = `+${ddiDigits}${numberDigits}`;
  return E164_PATTERN.test(e164) ? e164 : undefined;
}

/** E.164 → DDI e número, para preencher o campo de telefone na edição. */
export function splitE164(e164: string | undefined): { ddi: string; nationalNumber: string } {
  if (!e164 || !E164_PATTERN.test(e164)) {
    return { ddi: DEFAULT_DDI, nationalNumber: '' };
  }
  const known = [...COUNTRY_CODES]
    .map((country) => country.code as string)
    .sort((a, b) => b.length - a.length)
    .find((code) => e164.startsWith(code));
  const ddi = known ?? e164.slice(0, 3);
  return { ddi, nationalNumber: e164.slice(ddi.length) };
}

/** Quantos dígitos o número pode ter sem o DDI: 11 no Brasil; nos outros, o que cabe no E.164 (15 com o DDI). */
export function nationalDigitsLimit(ddi: string): number {
  if (ddi === DEFAULT_DDI) return 11;
  return Math.max(1, 15 - ddi.replace(/\D/g, '').length);
}

/**
 * Número sem o DDI, com a máscara brasileira (88) 99999-0000 aplicada aos poucos, para servir
 * também à digitação; de outros países (ou com dígitos demais para o Brasil), só os dígitos.
 */
export function formatNationalNumber(ddi: string, nationalNumber: string): string {
  const digits = nationalNumber.replace(/\D/g, '');
  if (ddi !== DEFAULT_DDI || digits.length <= 2 || digits.length > 11) return digits;
  const area = `(${digits.slice(0, 2)})`;
  if (digits.length <= 6) return `${area} ${digits.slice(2)}`;
  const split = digits.length > 10 ? 7 : 6;
  return `${area} ${digits.slice(2, split)}-${digits.slice(split)}`;
}

/**
 * Número começado que ainda não dá para gravar: no Brasil, menos dígitos que um celular (DDD + 9
 * dígitos); nos outros países, o que não forma um E.164 com o DDI.
 */
export function isIncompleteNationalNumber(ddi: string, nationalNumber: string): boolean {
  const digits = nationalNumber.replace(/\D/g, '');
  if (!digits) return false;
  if (ddi === DEFAULT_DDI) return digits.length < 11;
  return toE164(ddi, digits) === undefined;
}

/** E.164 → texto para exibir (AGENTS.md §12.4): DDI e o número com a máscara do país. */
export function formatPhoneForDisplay(e164: string | undefined): string {
  const { ddi, nationalNumber } = splitE164(e164);
  return nationalNumber ? `${ddi} ${formatNationalNumber(ddi, nationalNumber)}` : '';
}

/** Link do WhatsApp para um telefone em E.164; `null` se o telefone não for válido. */
export function whatsAppUrl(e164: string | undefined, text?: string): string | null {
  if (!e164 || !E164_PATTERN.test(e164)) return null;
  const base = `https://wa.me/${e164.slice(1)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
