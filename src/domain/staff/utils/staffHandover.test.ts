import { describe, expect, it } from 'vitest';
import type { StaffHandoverView } from '../types/staffConsole';
import {
  EMPTY_STAFF_HANDOVER,
  mergeStaffHandover,
  type StaffHandoverState,
  staffHandoverChoices,
  staffHandoverKey,
  staffHandoverMissing,
  staffHandoverSubject,
} from './staffHandover';

const group = (id: string, name = id) => ({ id, name, roleId: 'supportLead' as const, people: 2 });
const candidate = (uid: string) => ({ uid, displayName: uid, roleId: null, isOwner: false });
const view = (groups: string[], candidates: string[]): StaffHandoverView => ({
  groups: groups.map((id) => group(id, `Grupo ${id}`)),
  candidates: candidates.map(candidate),
});
const loaded = (next: StaffHandoverView, choices: Record<string, string> = {}) => ({
  ...mergeStaffHandover(EMPTY_STAFF_HANDOVER, next, false),
  choices,
});

describe('assunto da troca de dono', () => {
  it.each([
    [{ uid: 'staff-rui' }, 'uid:staff-rui'],
    [{ grantId: 'grant-1' }, 'grant:grant-1'],
    [{}, 'all'],
  ])('%j vira a chave %s e volta igual', (subject, key) => {
    expect(staffHandoverKey(subject)).toBe(key);
    expect(staffHandoverSubject(key)).toEqual(subject);
  });

  it('um uid com dois-pontos não se confunde com o prefixo', () => {
    expect(staffHandoverSubject(staffHandoverKey({ uid: 'a:b' }))).toEqual({ uid: 'a:b' });
  });
});

describe('lista nova do servidor (D46 regra 3)', () => {
  it('ao abrir, nada vem escolhido e não há aviso', () => {
    const state = mergeStaffHandover(EMPTY_STAFF_HANDOVER, view(['g1'], ['ana']), false);
    expect(state).toMatchObject({ loading: false, choices: {}, fresh: [], conflict: null });
    expect(staffHandoverMissing(state)).toEqual(['g1']);
  });

  it('depois da recusa, o grupo que chegou vem primeiro, marcado como novo, e a escolha fica', () => {
    const before = loaded(view(['g1'], ['ana']), { g1: 'ana' });
    const state = mergeStaffHandover(before, view(['g1', 'g2'], ['ana']), true);
    expect(state.view?.groups.map((item) => item.id)).toEqual(['g2', 'g1']);
    expect(state.fresh).toEqual(['g2']);
    expect(state.choices).toEqual({ g1: 'ana' });
    expect(state.conflict).toEqual({ kind: 'added', groups: ['Grupo g2'] });
    expect(staffHandoverMissing(state)).toEqual(['g2']);
  });

  it('recusa sem grupo novo avisa que mudou; escolha de quem não pode mais cuidar sai', () => {
    const before = loaded(view(['g1', 'g2'], ['ana', 'rui']), { g1: 'ana', g2: 'rui' });
    const state = mergeStaffHandover(before, view(['g1'], ['ana']), true);
    expect(state.conflict).toEqual({ kind: 'changed' });
    expect(state.choices).toEqual({ g1: 'ana' });
    expect(state.view?.groups.map((item) => item.id)).toEqual(['g1']);
  });

  it('o erro de campo some do grupo que saiu ou foi escolhido', () => {
    const before: StaffHandoverState = {
      ...loaded(view(['g1', 'g2'], ['ana']), { g1: 'ana' }),
      missing: ['g1', 'g2'],
    };
    expect(mergeStaffHandover(before, view(['g1'], ['ana']), false).missing).toEqual([]);
  });

  it('um grupo novo continua novo numa segunda recusa', () => {
    const first = mergeStaffHandover(
      loaded(view(['g1'], ['ana'])),
      view(['g1', 'g2'], ['ana']),
      true
    );
    const second = mergeStaffHandover(first, view(['g1', 'g2', 'g3'], ['ana']), true);
    expect(second.view?.groups.map((item) => item.id)).toEqual(['g2', 'g3', 'g1']);
    expect(second.conflict).toEqual({ kind: 'added', groups: ['Grupo g3'] });
  });
});

describe('o que vai ao servidor', () => {
  it('só os grupos da lista atual, com quem foi escolhido', () => {
    const state = { ...loaded(view(['g1', 'g2'], ['ana'])), choices: { g1: 'ana', gone: 'ana' } };
    expect(staffHandoverChoices(state)).toEqual({ g1: 'ana' });
    expect(staffHandoverMissing(state)).toEqual(['g2']);
  });

  it('sem grupos, vai vazio', () => {
    expect(staffHandoverChoices(loaded(view([], ['ana'])))).toEqual({});
  });
});
