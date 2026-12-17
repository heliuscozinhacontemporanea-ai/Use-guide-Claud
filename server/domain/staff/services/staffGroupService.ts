import { StaffError } from '../errors/staffError';
import type { StaffStorePort } from '../ports/staffStorePort';
import type { StaffRoleId } from '../types/staffRoles';
import type { StaffActor, StaffGroup, StaffMember, StaffScope } from '../types/staffTypes';
import { USE_GUIDE_ORG_ID } from '../types/staffTypes';
import { canManageGroup, managesAllGroups } from '../utils/grantPolicy';
import { ownerGapOf, type StaffOwnerGap } from '../utils/groupOwnerGap';
import { canOwnGroups } from '../utils/groupOwnership';
import { type StaffClock, systemClock } from './staffClock';

const GROUP_LIST_MAX = 100;
/** Concessões do dono lidas para explicar o "sem quem cuida"; a do papel que terminou é das últimas. */
const OWNER_GRANT_SCAN = 20;

/** Grupo com o "sem quem cuida" calculado na leitura (D46 regra 6); `null` quando o dono pode cuidar. */
export type StaffGroupEntry = StaffGroup & { ownerGap: StaffOwnerGap | null };

/** O grupo e o que mudou de fato: o formulário manda tudo, e a Auditoria registra só o que mudou. */
export interface StaffGroupUpdate {
  group: StaffGroup;
  ownerChanged: boolean;
  /** Nome ou escopo. */
  detailsChanged: boolean;
}

export interface StaffGroupInput {
  name: string;
  roleId: StaffRoleId;
  scope: StaffScope;
  ownerUid: string;
}

export type StaffGroupPatch = Partial<Omit<StaffGroupInput, 'roleId'>>;

/**
 * Grupos (EQ4, EQ5): um papel, um escopo e um dono, que faz a revisão a cada 3 meses (D45). O papel não
 * muda depois.
 */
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
    await this.assertOwner(input.ownerUid, now);
    const at = now.toISOString();
    const group: StaffGroup = {
      id: this.store.newId('group'),
      name: input.name.trim(),
      roleId: input.roleId,
      scope: input.scope,
      ownerUid: input.ownerUid,
      orgId: USE_GUIDE_ORG_ID,
      createdBy: actor.member.uid,
      createdAt: at,
      updatedAt: at,
    };
    await this.store.createGroup(group);
    return group;
  }

  /**
   * O dono muda nome e escopo; trocar o dono é do Administrador de acesso. O escopo novo vale na hora
   * para quem está no grupo.
   */
  async update(
    actor: StaffActor,
    groupId: string,
    patch: StaffGroupPatch
  ): Promise<StaffGroupUpdate> {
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
    let changes = { ownerChanged: false, detailsChanged: false };
    const updated = await this.store.updateGroup(
      groupId,
      (current) => {
        const next = {
          ...current,
          ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
          ...(patch.scope !== undefined ? { scope: patch.scope } : {}),
          ...(patch.ownerUid !== undefined ? { ownerUid: patch.ownerUid } : {}),
          updatedAt: now.toISOString(),
        };
        changes = {
          ownerChanged: next.ownerUid !== current.ownerUid,
          detailsChanged:
            next.name !== current.name ||
            JSON.stringify(next.scope) !== JSON.stringify(current.scope),
        };
        return next;
      },
      (member, updated) => ({
        ...member,
        grants: member.grants.map((grant) =>
          grant.groupId === updated.id ? { ...grant, scope: updated.scope } : grant
        ),
      })
    );
    return { group: updated, ...changes };
  }

  /** Quem cuida de todos e o Auditor veem todos; o líder vê os grupos de que é dono (EQ4). */
  async list(actor: StaffActor): Promise<StaffGroupEntry[]> {
    if (this.seesAllGroups(actor)) {
      return this.withOwnerGaps(await this.store.listGroups({ limit: GROUP_LIST_MAX }));
    }
    if (!actor.permissions.has('group.manage')) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para ver grupos.');
    }
    const own = await this.store.listGroups({ limit: GROUP_LIST_MAX, ownerUid: actor.member.uid });
    return this.withOwnerGaps(own);
  }

  async get(actor: StaffActor, groupId: string): Promise<StaffGroupEntry> {
    const group = await this.store.getGroup(groupId);
    const visible =
      group !== null &&
      (this.seesAllGroups(actor) || canManageGroup(actor.member, group, this.now()));
    if (!group || !visible) throw new StaffError('NOT_FOUND', 'Grupo não encontrado.');
    const [entry] = await this.withOwnerGaps([group]);
    return entry ?? { ...group, ownerGap: null };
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

  /** Lê os donos de uma vez e, só dos que não podem cuidar, as concessões que explicam o porquê. */
  private async withOwnerGaps(groups: StaffGroup[]): Promise<StaffGroupEntry[]> {
    const now = this.now();
    const ownerUids = [...new Set(groups.map((group) => group.ownerUid))];
    const owners = ownerUids.length > 0 ? await this.store.getMembers(ownerUids) : [];
    const ownerOf = (uid: string) => owners.find((member) => member.uid === uid) ?? null;
    const lacking = ownerUids.filter((uid) => {
      const owner = ownerOf(uid);
      return owner !== null && !canOwnGroups(owner, now);
    });
    const grants = new Map(
      await Promise.all(
        lacking.map(
          async (uid) =>
            [uid, await this.store.listGrants({ uid, limit: OWNER_GRANT_SCAN })] as const
        )
      )
    );
    return groups.map((group) => ({
      ...group,
      ownerGap: ownerGapOf(ownerOf(group.ownerUid), grants.get(group.ownerUid) ?? [], now),
    }));
  }

  /** O dono do grupo precisa ser da equipe, estar ativo e poder cuidar de grupos. */
  private async assertOwner(ownerUid: string, now: Date): Promise<void> {
    const owner = await this.store.getMember(ownerUid);
    if (!owner || !canOwnGroups(owner, now)) {
      throw new StaffError(
        'GROUP_OWNER_INVALID',
        'O dono do grupo precisa ser líder ou cuidar do acesso.'
      );
    }
  }
}
