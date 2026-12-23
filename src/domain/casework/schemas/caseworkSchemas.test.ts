import { describe, expect, it } from 'vitest';
import { caseDecisionSchema, caseReplySchema, consoleSearchSchema } from './caseworkSchemas';

const groups = [{ name: 'reason', values: ['money', 'legal'] }];
const messages = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message);

describe('caseDecisionSchema', () => {
  it('aceita uma opção da lista fechada e tira os espaços da nota', () => {
    const parsed = caseDecisionSchema(groups, false).parse({
      choices: { reason: 'money' },
      note: '  valor alto ',
    });
    expect(parsed).toEqual({ choices: { reason: 'money' }, note: 'valor alto' });
  });

  it('recusa sem escolha, fora da lista, e descarta campo a mais', () => {
    const schema = caseDecisionSchema(groups, false);
    expect(messages(schema.safeParse({ choices: { reason: null }, note: '' }))).toEqual([
      'validation.required',
    ]);
    expect(schema.safeParse({ choices: { reason: 'admin' }, note: '' }).success).toBe(false);
    expect(
      schema.parse({ choices: { reason: 'legal', isAdmin: 'true' }, note: '', status: 'resolved' })
    ).toEqual({ choices: { reason: 'legal' }, note: '' });
  });

  it('nota obrigatória quando explica o que falhou, e com limite', () => {
    const required = caseDecisionSchema([], true);
    expect(messages(required.safeParse({ choices: {}, note: ' a ' }))).toEqual([
      'casework.form.note',
    ]);
    expect(messages(required.safeParse({ choices: {}, note: 'x'.repeat(301) }))).toEqual([
      'casework.form.noteMax',
    ]);
  });
});

describe('caseReplySchema e consoleSearchSchema', () => {
  it('resposta: precisa de texto e de um destino conhecido', () => {
    expect(caseReplySchema.parse({ text: ' Oi ', after: 'wait' })).toEqual({
      text: 'Oi',
      after: 'wait',
    });
    expect(caseReplySchema.safeParse({ text: '  ', after: 'wait' }).success).toBe(false);
    expect(caseReplySchema.safeParse({ text: 'x'.repeat(1001), after: 'wait' }).success).toBe(
      false
    );
    expect(caseReplySchema.safeParse({ text: 'Oi', after: 'refund' }).success).toBe(false);
  });

  it('busca: de 2 a 120 caracteres, sem contar os espaços das pontas', () => {
    expect(consoleSearchSchema.parse({ text: ' 7k4m9xwr ' })).toEqual({ text: '7k4m9xwr' });
    expect(consoleSearchSchema.safeParse({ text: ' a ' }).success).toBe(false);
    expect(consoleSearchSchema.safeParse({ text: 'x'.repeat(121) }).success).toBe(false);
  });
});
