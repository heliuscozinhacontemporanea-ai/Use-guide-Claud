import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../../shared/i18n/consoleI18n';
import { staffGroupView } from '../../../adapters/inMemoryStaffFixtures';
import type { StaffOwnerGapView } from '../../../types/staffConsole';
import { groupsNoOwnerFirst, groupsWithoutOwner, ownerGapText } from './staffGroupFacts';

const gap = (overrides: Partial<StaffOwnerGapView>): StaffOwnerGapView => ({
  cause: 'temporaryEnded',
  roleId: 'supportLead',
  at: '2026-06-14T15:00:00.000Z',
  ...overrides,
});

describe('grupos sem quem cuida (EQ4; D46)', () => {
  const a = staffGroupView({ id: 'a' });
  const b = staffGroupView({ id: 'b', ownerGap: gap({}) });
  const c = staffGroupView({ id: 'c', ownerGap: null });
  const d = staffGroupView({ id: 'd', ownerGap: gap({ cause: 'firstAccess' }) });

  it('vêm primeiro, sem mudar a ordem dentro de cada parte', () => {
    expect(groupsNoOwnerFirst([a, b, c, d]).map((group) => group.id)).toEqual(['b', 'd', 'a', 'c']);
  });

  it('são contados; sem a lista, zero', () => {
    expect(groupsWithoutOwner([a, b, c, d])).toBe(2);
    expect(groupsWithoutOwner(null)).toBe(0);
  });
});

describe('por que ninguém cuida, numa frase (EQ5; D46 regra 6)', () => {
  const text = (value: StaffOwnerGapView) =>
    ownerGapText(value, 'Tiago B.', consoleI18n.t, 'pt-BR');

  beforeAll(async () => {
    await consoleI18nReady;
    await consoleI18n.changeLanguage('pt-BR');
  });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T13:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('acesso temporário: papel e o dia, no fuso de Brasília', () => {
    expect(text(gap({}))).toBe(
      'O acesso temporário de Tiago B. como Líder de atendimento terminou em 14 de jun., e ninguém cuida deste grupo.'
    );
  });

  it('o dia é o de Brasília, mesmo perto da meia-noite UTC', () => {
    expect(text(gap({ at: '2026-06-15T02:30:00.000Z' }))).toContain('terminou em 14 de jun.');
  });

  it('treinamento não feito: sem data', () => {
    expect(text(gap({ cause: 'roleTraining', at: null }))).toBe(
      'O treinamento de Tiago B. como Líder de atendimento não foi feito, e ninguém cuida deste grupo.'
    );
  });

  it('saiu da equipe: sem nome nem papel', () => {
    expect(text(gap({ cause: 'offboarded', roleId: null, at: null }))).toBe(
      'Quem cuidava deste grupo saiu da equipe, e ninguém cuida dele.'
    );
  });

  it.each([
    ['sem data', gap({ cause: 'notReviewed', at: null })],
    ['sem papel', gap({ cause: 'roleEnded', roleId: null })],
    ['treinamento sem papel', gap({ cause: 'roleTraining', roleId: null, at: null })],
  ])('%s: diz só que a pessoa não pode mais cuidar', (_case, value) => {
    expect(text(value)).toBe('Tiago B. não pode mais cuidar de grupos, e ninguém cuida deste.');
  });
});
