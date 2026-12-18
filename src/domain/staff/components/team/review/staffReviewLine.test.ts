import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../../shared/i18n/consoleI18n';
import type { StaffReviewItemView } from '../../../types/staffConsole';
import { staffReviewLine } from './staffReviewLine';

const item = (overrides: Partial<StaffReviewItemView>): StaffReviewItemView => ({
  grantId: 'grant-rui',
  uid: 'staff-rui',
  displayName: 'Rui P.',
  groupId: 'group-0',
  groupName: 'Atendimento pt-BR',
  roleId: 'supportLead',
  since: '2026-09-08T13:00:00.000Z',
  endsAt: null,
  kept: false,
  trainingCurrent: true,
  ownedGroups: 0,
  ...overrides,
});

describe('linha de cada pessoa na revisão (EQ11; D46)', () => {
  const line = (value: StaffReviewItemView) => staffReviewLine(value, consoleI18n.t, 'pt-BR');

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

  it('sem grupos, só desde quando e o treinamento', () => {
    expect(line(item({}))).toBe('desde 8 de set. · treinamento em dia');
  });

  it.each([
    [1, 'desde 8 de set. · treinamento em dia · cuida de 1 grupo'],
    [2, 'desde 8 de set. · treinamento em dia · cuida de 2 grupos'],
  ])('enquanto falta revisar, diz de quantos grupos cuida (%i)', (ownedGroups, expected) => {
    expect(line(item({ ownedGroups }))).toBe(expected);
  });

  it('depois de mantida, não repete os grupos', () => {
    expect(line(item({ ownedGroups: 2, kept: true }))).toBe('desde 8 de set.');
  });
});
