import { StaffError } from '../errors/staffError';
import type { StaffStorePort } from '../ports/staffStorePort';
import { STAFF_ROLES, type StaffRoleId } from '../types/staffRoles';
import type { StaffActor, StaffGroup, StaffMember, StaffScope } from '../types/staffTypes';
import { USE_GUIDE_ORG_ID } from '../types/staffTypes';
import { canManageGroup, managesAllGroups } from '../utils/grantPolicy';
import { staffPermissionsOf } from '../utils/staffAccess';
import { type StaffClock, systemClock } from './staffClock';

const GROUP_LIST_MAX = 100;

export interface StaffGroupInput {
  name: string;
  roleId: StaffRoleId;
  scope: StaffScope;
  ownerUid: string;
  validityDays: number;
}

export type StaffGroupPatch = Partial<Omit<StaffGroupInput, 'roleId'>>;

/** Grupos (EQ4, EQ5): um papel, um escopo, um dono e uma validade. O papel não muda depois. */
export class StaffGroupService {
  constructor(
    private readonly store: StaffStorePort,
    private readonly now: StaffClock = systemClock
  ) {}

  /** O Administrador de acesso (ou o Responsável) cria o grupo e escolhe o dono. */
  async create(actor: StaffActor, input: StaffGroupInput): Promise<StaffGroup> {
    const now = this.now();
    if (!managesAllGroups(actor.member, now)) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para criar grupos.');
    }
    assertValidity(input.roleId, input.validityDays);
    await this.assertOwner(input.ownerUid, now);
    const at = now.toISOString();
    const group: StaffGroup = {
      id: this.store.newId('group'),
      name: input.name.trim(),
      roleId: input.roleId,
      scope: input.scope,
      ownerUid: input.ownerUid,
      orgId: USE_GUIDE_ORG_ID,
      validityDays: input.validityDays,
      createdBy: actor.member.uid,
      createdAt: at,
      updatedAt: at,
    };
    await this.store.createGroup(group);
    return group;
  }

  /**
   * O dono muda nome, escopo e validade; trocar o dono é do Administrador de acesso. O escopo novo
   * vale na hora para quem está no grupo; a validade nova, para as próximas concessões.
   */
  async update(actor: StaffActor, groupId: string, patch: StaffGroupPatch): Promise<StaffGroup> {
    const now = this.now();
    const group = await this.store.getGroup(groupId);
    if (!group || !canManageGroup(actor.member, group, now)) {
      throw new StaffError('NOT_FOUND', 'Grupo não encontrado.');
    }
    if (patch.ownerUid !== undefined && patch.ownerUid !== group.ownerUid) {
      if (!managesAllGroups(actor.member, now)) {
        throw new StaffError('FORBIDDEN', 'Só o Administrador de acesso troca o dono do grupo.');
      }
      await this.assertOwner(patch.ownerUid, now);
    }
    if (patch.validityDays !== undefined) assertValidity(group.roleId, patch.validityDays);
    return this.store.updateGroup(
      groupId,
      (current) => ({
        ...current,
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.scope !== undefined ? { scope: patch.scope } : {}),
        ...(patch.ownerUid !== undefined ? { ownerUid: patch.ownerUid } : {}),
        ...(patch.validityDays !== undefined ? { validityDays: patch.validityDays } : {}),
        updatedAt: now.toISOString(),
      }),
      (member, updated) => ({
        ...member,
        grants: member.grants.map((grant) =>
          grant.groupId === updated.id ? { ...grant, scope: updated.scope } : grant
        ),
      })
    );
  }

  /** Quem cuida de todos e o Auditor veem todos; o líder vê os grupos de que é dono (EQ4). */
  async list(actor: StaffActor): Promise<StaffGroup[]> {
    if (this.seesAllGroups(actor)) return this.store.listGroups({ limit: GROUP_LIST_MAX });
    if (!actor.permissions.has('group.manage')) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para ver grupos.');
    }
    return this.store.listGroups({ limit: GROUP_LIST_MAX, ownerUid: actor.member.uid });
  }

  async get(actor: StaffActor, groupId: string): Promise<StaffGroup> {
    const group = await this.store.getGroup(groupId);
    const visible =
      group !== null &&
      (this.seesAllGroups(actor) || canManageGroup(actor.member, group, this.now()));
    if (!group || !visible) throw new StaffError('NOT_FOUND', 'Grupo não encontrado.');
    return group;
  }

  /** Os grupos das concessões da própria pessoa (Antes de começar, Início e "quem cuida do seu grupo"). */
  async ofMember(member: StaffMember): Promise<StaffGroup[]> {
    const ids = [...new Set(member.grants.map((grant) => grant.groupId))];
    return ids.length > 0 ? this.store.getGroups(ids) : [];
  }

  /** O líder lê a equipe, mas no Equipe só cuida dos próprios grupos (proposta seção 4.3). */
  private seesAllGroups(actor: StaffActor): boolean {
    if (managesAllGroups(actor.member, this.now())) return true;
    return actor.permissions.has('staff.read') && !actor.permissions.has('group.manage');
  }

  /** O dono do grupo precisa ser da equipe, estar ativo e poder cuidar de grupos. */
  private async assertOwner(ownerUid: string, now: Date): Promise<void> {
    const owner = await this.store.getMember(ownerUid);
    if (!owner || !staffPermissionsOf(owner, now).has('group.manage')) {
      throw new StaffError(
        'GROUP_OWNER_INVALID',
        'O dono do grupo precisa ser líder ou cuidar do acesso.'
      );
    }
  }
}

function assertValidity(roleId: StaffRoleId, validityDays: number): void {
  if (validityDays > STAFF_ROLES[roleId].validityDays) {
    throw new StaffError('VALIDITY_TOO_LONG', 'A validade passa do prazo máximo do papel.');
  }
}
