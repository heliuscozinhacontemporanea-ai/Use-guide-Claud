import type { StaffStorePort } from '../ports/staffStorePort';
import { STAFF_ROLE_IDS, type StaffRoleId } from '../types/staffRoles';

/** Alvo de uma ação da equipe, como a Auditoria guarda (`staffMember`, `staffGrant`…). */
export interface StaffTargetRef {
  type: string;
  id: string;
}

/**
 * O que a tela mostra no lugar do id (AU1, AU2). Cada campo só existe quando faz sentido para o tipo
 * do alvo; `null` é quem saiu da equipe (o nome sai da ficha) ou o que já foi apagado. Sem e-mail. O
 * `personUid` deixa a tela não repetir a pessoa quando o alvo é quem agiu (aceitar o convite concede o
 * papel à própria pessoa); nomes iguais não servem para isso.
 */
export interface StaffTargetLabel {
  personUid?: string;
  personName?: string | null;
  roleId?: StaffRoleId;
  groupName?: string | null;
}

export const staffTargetKey = (target: StaffTargetRef) => `${target.type}:${target.id}`;

const asRoleId = (value: string | undefined): StaffRoleId | undefined =>
  (STAFF_ROLE_IDS as readonly string[]).includes(value ?? '') ? (value as StaffRoleId) : undefined;

/** Rótulos dos alvos de uma página da Auditoria, com uma leitura em lote por coleção. */
export class StaffTargetLabelService {
  constructor(private readonly store: StaffStorePort) {}

  async labelsOf(targets: readonly StaffTargetRef[]): Promise<Map<string, StaffTargetLabel>> {
    const ids = (type: string) => [
      ...new Set(targets.filter((target) => target.type === type).map((target) => target.id)),
    ];
    // O treinamento do papel guarda `uid:papel` no alvo, para a Auditoria saber qual papel.
    const memberRefs = ids('staffMember').map((id) => {
      const [uid = id, roleId] = id.split(':');
      return { id, uid, roleId: asRoleId(roleId) };
    });
    // A troca de dono guarda `grupo:uid`, para a Auditoria dizer quem passou a cuidar (D46).
    const groupRefs = ids('staffGroup').map((id) => {
      const [groupId = id, ownerUid] = id.split(':');
      return { id, groupId, ownerUid };
    });
    const [grants, invites] = await Promise.all([
      this.store.getGrants(ids('staffGrant')),
      this.store.getInvites(ids('staffInvite')),
    ]);
    const uids = [
      ...new Set([
        ...memberRefs.map((ref) => ref.uid),
        ...grants.map((g) => g.uid),
        ...groupRefs.flatMap((ref) => ref.ownerUid ?? []),
      ]),
    ];
    const groupIds = [
      ...new Set([...groupRefs.map((ref) => ref.groupId), ...invites.map((i) => i.groupId)]),
    ];
    const [members, groups] = await Promise.all([
      uids.length ? this.store.getMembers(uids) : [],
      groupIds.length ? this.store.getGroups(groupIds) : [],
    ]);
    const nameOf = (uid: string) => members.find((m) => m.uid === uid)?.displayName ?? null;
    const groupOf = (id: string) => groups.find((g) => g.id === id)?.name ?? null;

    const labels = new Map<string, StaffTargetLabel>();
    for (const ref of memberRefs) {
      labels.set(staffTargetKey({ type: 'staffMember', id: ref.id }), {
        personUid: ref.uid,
        personName: nameOf(ref.uid),
        ...(ref.roleId ? { roleId: ref.roleId } : {}),
      });
    }
    for (const id of ids('staffGrant')) {
      const grant = grants.find((g) => g.id === id);
      labels.set(
        staffTargetKey({ type: 'staffGrant', id }),
        grant
          ? { personUid: grant.uid, personName: nameOf(grant.uid), roleId: grant.roleId }
          : { personName: null }
      );
    }
    for (const ref of groupRefs) {
      labels.set(staffTargetKey({ type: 'staffGroup', id: ref.id }), {
        groupName: groupOf(ref.groupId),
        ...(ref.ownerUid ? { personUid: ref.ownerUid, personName: nameOf(ref.ownerUid) } : {}),
      });
    }
    for (const id of ids('staffInvite')) {
      const invite = invites.find((i) => i.id === id);
      labels.set(
        staffTargetKey({ type: 'staffInvite', id }),
        invite ? { groupName: groupOf(invite.groupId), roleId: invite.roleId } : { groupName: null }
      );
    }
    return labels;
  }
}
