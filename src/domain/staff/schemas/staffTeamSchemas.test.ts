import { describe, expect, it } from 'vitest';
import { staffEndsOn, staffInviteFormSchema, staffProposalSchema } from './staffTeamSchemas';

// 10 de dezembro de 2026, 23:30 em Brasília (UTC−3): em UTC já é dia 11, e "amanhã" é o 11 de Brasília.
const NOW = () => new Date('2026-12-11T02:30:00.000Z');
const invite = staffInviteFormSchema(NOW);
const proposal = staffProposalSchema(['coverage'], NOW);
const base = { workEmail: 'ana@atende.com.br', groupId: 'group-0', note: '' };

const firstMessage = (result: {
  success: boolean;
  error?: { issues: Array<{ message: string; path: PropertyKey[] }> };
}) => (result.success ? null : result.error?.issues[0]);

describe('acesso do convite e da proposta (EQ10, EQ3b; D45)', () => {
  it('sem data de fim ignora o "Até" e não manda dia', () => {
    const parsed = invite.parse({ ...base, access: 'permanent', endsOn: 'qualquer' });
    expect(staffEndsOn(parsed)).toEqual({});
  });

  it('temporário sem dia pede o campo', () => {
    expect(firstMessage(invite.safeParse({ ...base, access: 'temporary', endsOn: '' }))).toEqual(
      expect.objectContaining({ message: 'validation.required', path: ['endsOn'] })
    );
  });

  it('o dia vai de amanhã até 180 dias, contados no dia de Brasília', () => {
    const at = (endsOn: string) => invite.safeParse({ ...base, access: 'temporary', endsOn });
    expect(at('2026-12-10').success).toBe(false);
    expect(firstMessage(at('2026-12-10'))?.message).toBe('validation.endsOn');
    expect(at('2026-12-11').success).toBe(true);
    expect(at('2027-06-08').success).toBe(true);
    expect(at('2027-06-09').success).toBe(false);
  });

  it('recusa dia que não existe ou fora do formato', () => {
    const at = (endsOn: string) => invite.safeParse({ ...base, access: 'temporary', endsOn });
    expect(at('2027-02-30').success).toBe(false);
    expect(at('31/01/2027').success).toBe(false);
    expect(at('2027-01-31T23:59').success).toBe(false);
  });

  it('a proposta temporária manda só o dia; campos a mais não passam', () => {
    const parsed = proposal.parse({
      reason: 'coverage',
      note: '',
      groupId: 'group-0',
      access: 'temporary',
      endsOn: '2027-01-31',
      endsAt: '2099-01-01T00:00:00.000Z',
      uid: 'outra-pessoa',
    });
    expect(parsed).not.toHaveProperty('endsAt');
    expect(parsed).not.toHaveProperty('uid');
    expect(staffEndsOn(parsed)).toEqual({ endsOn: '2027-01-31' });
  });

  it('o tipo de acesso é um dos dois', () => {
    expect(invite.safeParse({ ...base, access: 'forever', endsOn: '' }).success).toBe(false);
  });
});
