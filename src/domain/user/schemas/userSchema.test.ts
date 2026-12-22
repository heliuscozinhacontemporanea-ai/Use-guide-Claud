import { describe, expect, it } from 'vitest';
import { updatePasswordSchema } from './userSchema';

const messages = (data: unknown) => {
  const result = updatePasswordSchema.safeParse(data);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('updatePasswordSchema (Alterar senha)', () => {
  it('aceita a senha nova dentro da regra única', () => {
    expect(messages({ current: 'antiga', new: 'Senha123!', confirm: 'Senha123!' })).toEqual([]);
  });

  it('senha nova fora da regra: sem símbolo, curta ou com mais de 100 caracteres', () => {
    for (const value of ['Senha1234', 'Aa1!aaa', `Aa1!${'a'.repeat(97)}`]) {
      expect(messages({ current: 'antiga', new: value, confirm: value })).toContain(
        'account.validation.newRules'
      );
    }
  });

  it('confirmação diferente aponta o campo de confirmação', () => {
    const result = updatePasswordSchema.safeParse({
      current: 'antiga',
      new: 'Senha123!',
      confirm: 'Senha123?',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      message: 'account.validation.mismatch',
      path: ['confirm'],
    });
  });

  it('pede a senha atual', () => {
    expect(messages({ current: '', new: 'Senha123!', confirm: 'Senha123!' })).toContain(
      'account.validation.currentRequired'
    );
  });
});
