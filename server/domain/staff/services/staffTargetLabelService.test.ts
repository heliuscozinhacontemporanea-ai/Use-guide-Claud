import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffGrant, StaffInvite } from '../types/staffTypes';
import { StaffTargetLabelService, staffTargetKey } from './staffTargetLabelService';

const AT = '2026-12-01T12:00:00.000Z';
const LATER = '2027-06-01T00:00:00.000Z';

const grant = (id: string, uid: string): StaffGrant => ({
  id,
  uid,
  groupId: 'g-s2',
  roleId: 'support2',
  status: 'pending',
  proposedBy: 'lead1',
  proposedAt: AT,
  reason: 'coverage',
  decidedBy: null,
  decidedAt: null,
  approvalMode: null,
  approvalDeadline: LATER,
  endsAt: null,
  reviewedAt: null,
  reviewedBy: null,
  replacesGrantId: null,
  endedBy: null,
  endedAt: null,
});

const invite = (id: string, groupId: string): StaffInvite => ({
  id,
  tokenHash: 'hash',
  workEmail: 'lia@atende.com.br',
  orgId: 'useguide',
  groupId,
  roleId: 'support1',
  endsAt: null,
  status: 'pending',
  invitedBy: 'lead1',
  createdAt: AT,
  expiresAt: LATER,
  purgeAt: LATER,
  acceptedUid: null,
  acceptedAt: null,
});

describe('StaffTargetLabelService', () => {
  let store: InMemoryStaffStore;
  let service: StaffTargetLabelService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    seedStaffScenario(store, AT);
    store.grants.set('gr1', grant('gr1', 'agent'));
    store.invites.set('in1', invite('in1', 'g-s1'));
    service = new StaffTargetLabelService(store);
  });

  const labelOf = async (type: string, id: string) =>
    (await service.labelsOf([{ type, id }])).get(staffTargetKey({ type, id }));

  it('pessoa: o nome; no treinamento, também o papel do alvo', async () => {
    expect(await labelOf('staffMember', 'agent')).toEqual({
      personUid: 'agent',
      personName: 'agent X.',
    });
    expect(await labelOf('staffMember', 'agent:support1')).toEqual({
      personUid: 'agent',
      personName: 'agent X.',
      roleId: 'support1',
    });
  });

  it('concessão: a pessoa e o papel', async () => {
    expect(await labelOf('staffGrant', 'gr1')).toEqual({
      personUid: 'agent',
      personName: 'agent X.',
      roleId: 'support2',
    });
  });

  it('grupo: o nome; convite: o grupo e o papel, nunca o e-mail', async () => {
    expect(await labelOf('staffGroup', 'g-s1')).toEqual({ groupName: 'g-s1' });
    const label = await labelOf('staffInvite', 'in1');
    expect(label).toEqual({ groupName: 'g-s1', roleId: 'support1' });
    expect(JSON.stringify(label)).not.toContain('@');
  });

  it('troca de dono: o grupo e quem passou a cuidar (D46)', async () => {
    expect(await labelOf('staffGroup', 'g-s1:agent')).toEqual({
      groupName: 'g-s1',
      personUid: 'agent',
      personName: 'agent X.',
    });
    expect(await labelOf('staffGroup', 'apagado:saiu')).toEqual({
      groupName: null,
      personUid: 'saiu',
      personName: null,
    });
  });

  it('quem saiu da equipe e o que já foi apagado ficam null', async () => {
    expect(await labelOf('staffMember', 'saiu')).toEqual({ personUid: 'saiu', personName: null });
    expect(await labelOf('staffGrant', 'apagada')).toEqual({ personName: null });
    expect(await labelOf('staffInvite', 'apagado')).toEqual({ groupName: null });
    expect(await labelOf('staffGroup', 'apagado')).toEqual({ groupName: null });
  });

  it('papel desconhecido no alvo do treinamento não vira rótulo', async () => {
    expect(await labelOf('staffMember', 'agent:inventado')).toEqual({
      personUid: 'agent',
      personName: 'agent X.',
    });
  });

  it('uma leitura em lote por coleção, sem repetir ids', async () => {
    const members = vi.spyOn(store, 'getMembers');
    const groups = vi.spyOn(store, 'getGroups');
    const labels = await service.labelsOf([
      { type: 'staffMember', id: 'agent' },
      { type: 'staffMember', id: 'agent' },
      { type: 'staffGrant', id: 'gr1' },
      { type: 'staffGroup', id: 'g-s1' },
      { type: 'staffInvite', id: 'in1' },
    ]);
    expect(labels.size).toBe(4);
    expect(members).toHaveBeenCalledTimes(1);
    expect(members).toHaveBeenCalledWith(['agent']);
    expect(groups).toHaveBeenCalledTimes(1);
    expect(groups).toHaveBeenCalledWith(['g-s1']);
  });

  it('sem alvos, não lê nada', async () => {
    const members = vi.spyOn(store, 'getMembers');
    expect((await service.labelsOf([])).size).toBe(0);
    expect(members).not.toHaveBeenCalled();
  });
});
