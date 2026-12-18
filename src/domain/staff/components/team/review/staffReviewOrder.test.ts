import { describe, expect, it } from 'vitest';
import type { StaffReviewItemView } from '../../../types/staffConsole';
import { inOrder, pendingFirst, reviewGroups } from './staffReviewOrder';

const item = (grantId: string, groupId: string, kept = false): StaffReviewItemView => ({
  grantId,
  uid: `uid-${grantId}`,
  displayName: grantId,
  groupId,
  groupName: groupId,
  roleId: 'support1',
  since: '2026-09-08T13:00:00.000Z',
  endsAt: null,
  kept,
  trainingCurrent: true,
  ownedGroups: 0,
});

describe('ordem da revisão (EQ11)', () => {
  const server = [item('a', 'g1', true), item('b', 'g1'), item('c', 'g2'), item('d', 'g1')];

  it('as pendentes primeiro, na ordem do servidor', () => {
    expect(pendingFirst(server).map((entry) => entry.grantId)).toEqual(['b', 'c', 'd', 'a']);
  });

  it('manter não reordena: a lista segue a ordem de quando a tela abriu', () => {
    const order = pendingFirst(server).map((entry) => entry.grantId);
    const afterKeep = server.map((entry) =>
      entry.grantId === 'b' ? { ...entry, kept: true } : entry
    );
    expect(inOrder(afterKeep, order).map((entry) => entry.grantId)).toEqual(['b', 'c', 'd', 'a']);
  });

  it('quem não estava quando a tela abriu vai para o fim', () => {
    expect(inOrder([item('z', 'g1'), ...server], ['c', 'a']).map((entry) => entry.grantId)).toEqual(
      ['c', 'a', 'z', 'b', 'd']
    );
  });

  it('grupos na ordem em que aparecem, sem reordenar as pessoas', () => {
    const groups = reviewGroups(inOrder(server, ['b', 'c', 'd', 'a']));
    expect(
      groups.map((group) => [group.groupId, group.items.map((entry) => entry.grantId)])
    ).toEqual([
      ['g1', ['b', 'd', 'a']],
      ['g2', ['c']],
    ]);
  });
});
