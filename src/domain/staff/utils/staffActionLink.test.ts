import { describe, expect, it } from 'vitest';
import { parseStaffActionLink, staffActionFailure } from './staffActionLink';

const parse = (query: string) => parseStaffActionLink(new URLSearchParams(query));

describe('parseStaffActionLink', () => {
  it('lê o modo, o código e o locatário do link do Firebase', () => {
    expect(parse('mode=resetPassword&oobCode=abc&tenantId=equipe-x&apiKey=k&lang=fr')).toEqual({
      mode: 'resetPassword',
      link: { code: 'abc', tenantId: 'equipe-x' },
    });
  });

  it('sem locatário, o link segue com `tenantId` nulo (o adaptador recusa)', () => {
    expect(parse('mode=verifyEmail&oobCode=abc').link).toEqual({ code: 'abc', tenantId: null });
  });

  it('modo desconhecido ou sem código: sem link', () => {
    expect(parse('mode=signIn&oobCode=abc')).toEqual({ mode: null, link: null });
    expect(parse('mode=verifyEmail&oobCode=%20')).toEqual({ mode: 'verifyEmail', link: null });
    expect(parse('')).toEqual({ mode: null, link: null });
  });
});

describe('staffActionFailure', () => {
  it('link de outro locatário é a CA3b nos dois modos', () => {
    expect(staffActionFailure('resetPassword', 'LINK_WRONG_TENANT')).toBe('emailLinkInvalid');
    expect(staffActionFailure('verifyEmail', 'LINK_WRONG_TENANT')).toBe('emailLinkInvalid');
  });

  it('link usado, vencido ou de conta que não existe mais: CA3 na senha, CA3b no e-mail', () => {
    for (const code of ['LINK_INVALID', 'INVALID_CREDENTIALS', 'ACCOUNT_DISABLED']) {
      expect(staffActionFailure('resetPassword', code)).toBe('passwordLinkInvalid');
      expect(staffActionFailure('verifyEmail', code)).toBe('emailLinkInvalid');
    }
  });

  it('sem internet ou serviço fora: tentar de novo', () => {
    expect(staffActionFailure('verifyEmail', 'NETWORK')).toBe('retry');
    expect(staffActionFailure('resetPassword', 'RATE_LIMITED')).toBe('retry');
  });

  it('sem modo: CA3b', () => {
    expect(staffActionFailure(null, 'NETWORK')).toBe('emailLinkInvalid');
  });
});
