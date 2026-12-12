import { describe, expect, it } from 'vitest';
import {
  isPasswordDifferentFromEmail,
  STAFF_PASSWORD_MIN,
  staffCodeSchema,
  staffDeclaredUsernameSchema,
  staffForgotPasswordSchema,
  staffInviteNameSchema,
  staffPasswordSchema,
  staffPhoneSchema,
  staffSignInSchema,
} from './staffAccessSchemas';

const firstMessage = (result: {
  success: boolean;
  error?: { issues: Array<{ message: string }> };
}) => (result.success ? null : result.error?.issues[0]?.message);

describe('staffSignInSchema (EN1)', () => {
  it('aceita e-mail e senha e tira os espaços do e-mail', () => {
    const parsed = staffSignInSchema.parse({ email: '  lia@useguide.com.br ', password: 'x' });
    expect(parsed).toEqual({ email: 'lia@useguide.com.br', password: 'x' });
  });

  it('recusa e-mail vazio ou inválido com a chave de tradução', () => {
    expect(firstMessage(staffSignInSchema.safeParse({ email: '', password: 'x' }))).toBe(
      'validation.required'
    );
    expect(firstMessage(staffSignInSchema.safeParse({ email: 'lia', password: 'x' }))).toBe(
      'validation.email'
    );
    expect(firstMessage(staffSignInSchema.safeParse({ email: 'lia@a.com', password: '' }))).toBe(
      'validation.required'
    );
  });

  it('descarta campos a mais vindos do formulário', () => {
    const parsed = staffSignInSchema.parse({
      email: 'lia@useguide.com.br',
      password: 'x',
      isAdmin: true,
      tenantId: 'outro',
    });
    expect(parsed).toEqual({ email: 'lia@useguide.com.br', password: 'x' });
  });

  it('o mesmo e-mail vale para "Esqueci a senha"', () => {
    expect(staffForgotPasswordSchema.safeParse({ email: 'lia@useguide.com.br' }).success).toBe(
      true
    );
    expect(staffForgotPasswordSchema.safeParse({ email: 'nada' }).success).toBe(false);
  });
});

describe('staffInviteNameSchema (CV1)', () => {
  it.each(['Lia S.', "D'Ávila", 'Ana-Clara', 'Élise'])('aceita "%s"', (name) => {
    expect(staffInviteNameSchema.safeParse({ displayName: name }).success).toBe(true);
  });

  it.each(['L', '1Lia', 'Lia <b>', 'a'.repeat(41), ' '])('recusa "%s"', (name) => {
    expect(firstMessage(staffInviteNameSchema.safeParse({ displayName: name }))).toBe(
      'validation.name'
    );
  });

  it('descarta papel ou grupo enviados junto do nome', () => {
    expect(
      staffInviteNameSchema.parse({ displayName: 'Lia S.', roleId: 'owner', groupId: 'g1' })
    ).toEqual({ displayName: 'Lia S.' });
  });
});

describe('staffPasswordSchema (CV2)', () => {
  const schema = staffPasswordSchema('lia@useguide.com.br');

  it(`pede pelo menos ${STAFF_PASSWORD_MIN} caracteres`, () => {
    expect(schema.safeParse({ password: 'a'.repeat(STAFF_PASSWORD_MIN - 1) }).success).toBe(false);
    expect(schema.safeParse({ password: 'a'.repeat(STAFF_PASSWORD_MIN) }).success).toBe(true);
  });

  it('recusa a senha igual ao e-mail, sem diferença de maiúsculas', () => {
    expect(firstMessage(schema.safeParse({ password: 'LIA@useguide.com.br' }))).toBe(
      'validation.password'
    );
    expect(isPasswordDifferentFromEmail('lia@useguide.com.br ', 'Lia@UseGuide.com.br')).toBe(false);
    expect(isPasswordDifferentFromEmail('qualquer-coisa', null)).toBe(true);
  });
});

describe('código e celular (EN2, EN3)', () => {
  it.each(['123456', '000000'])('aceita o código "%s"', (code) => {
    expect(staffCodeSchema.safeParse({ code }).success).toBe(true);
  });

  it.each(['12345', '1234567', '12a456', ' 123456'])('recusa o código "%s"', (code) => {
    expect(firstMessage(staffCodeSchema.safeParse({ code }))).toBe('validation.code');
  });

  it('celular com espaços, traço e parênteses vira E.164', () => {
    expect(staffPhoneSchema.parse({ phone: '+55 (88) 99999-0001' })).toEqual({
      phone: '+5588999990001',
    });
  });

  it.each(['88999990001', '+0 88 9999', '+55 88 9999 9999 9999 99'])('recusa "%s"', (phone) => {
    expect(firstMessage(staffPhoneSchema.safeParse({ phone }))).toBe('errors.INVALID_PHONE');
  });
});

describe('staffDeclaredUsernameSchema (EN4c)', () => {
  it('normaliza o @ como o app: tira o @, os espaços e as maiúsculas', () => {
    expect(staffDeclaredUsernameSchema.parse(' @Ana.Jeri ')).toBe('ana.jeri');
  });

  it.each(['ab', '.ana', 'ana.', 'a..na', 'ana jeri', 'ána', 'a'.repeat(31)])(
    'recusa "%s"',
    (value) => {
      expect(firstMessage(staffDeclaredUsernameSchema.safeParse(value))).toBe('accounts.invalid');
    }
  );
});
