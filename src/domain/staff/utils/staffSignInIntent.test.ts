import { describe, expect, it } from 'vitest';
import { readStaffSignInIntent } from './staffSignInIntent';

describe('readStaffSignInIntent', () => {
  it('lê o e-mail e o "Esqueci a senha"', () => {
    expect(readStaffSignInIntent({ email: 'lia@useguide.test' })).toEqual({
      email: 'lia@useguide.test',
    });
    expect(readStaffSignInIntent({ forgot: true })).toEqual({ forgot: true });
  });

  it('ignora o que não tem o formato esperado', () => {
    expect(readStaffSignInIntent(null)).toEqual({});
    expect(readStaffSignInIntent('x')).toEqual({});
    expect(readStaffSignInIntent({ email: 42, forgot: 'sim', isAdmin: true })).toEqual({});
    expect(readStaffSignInIntent({ email: `${'a'.repeat(250)}@x.test` })).toEqual({});
  });
});
