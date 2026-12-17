import {
  createSharedResource,
  type SharedResourceState,
  useSharedResource,
} from '../../../shared/hooks/sharedResource';
import { getStaffReviewUseCase } from '../application/usecases/getStaffReviewUseCase';
import { listStaffDirectoryUseCase } from '../application/usecases/listStaffDirectoryUseCase';
import { listStaffGrantsUseCase } from '../application/usecases/listStaffGrantsUseCase';
import { listStaffGroupsUseCase } from '../application/usecases/listStaffGroupsUseCase';
import { listStaffInvitesUseCase } from '../application/usecases/listStaffInvitesUseCase';
import type {
  ConsoleMe,
  StaffGrantView,
  StaffGroupView,
  StaffInviteView,
  StaffMemberView,
  StaffReviewItemView,
  StaffReviewView,
} from '../types/staffConsole';
import { staffCan, staffManagesAllGroups } from '../utils/staffCan';

// Uma leitura de cada para o Início, a Equipe e os selos abertos juntos, guardada por pessoa (a chave
// é o uid de quem está no console).
const directory = createSharedResource(listStaffDirectoryUseCase);
const groups = createSharedResource(listStaffGroupsUseCase);
const invites = createSharedResource(() => listStaffInvitesUseCase('pending'));
const pendingGrants = createSharedResource(() => listStaffGrantsUseCase({ status: 'pending' }));
const review = createSharedResource(getStaffReviewUseCase);

// Mesmas regras de leitura do servidor: sem a permissão, a tela nem pede.
const READS = {
  directory: { resource: directory, permissions: ['staff.read'] },
  groups: { resource: groups, permissions: ['staff.read', 'group.manage'] },
  invites: { resource: invites, permissions: ['staff.invite', 'group.manage'] },
  grants: { resource: pendingGrants, permissions: ['staff.read', 'grant.approve'] },
  review: { resource: review, permissions: ['group.manage'] },
} as const;

export type StaffTeamPart = keyof typeof READS;

const keyOf = (me: ConsoleMe, part: StaffTeamPart) =>
  staffCan(me, ...READS[part].permissions) ? me.member.uid : null;

/** Pessoas ativas e no primeiro acesso (nomes, contagens e pessoas de cada grupo). */
export function useStaffDirectory(me: ConsoleMe): SharedResourceState<StaffMemberView[]> {
  return useSharedResource(directory, keyOf(me, 'directory'));
}

/** Grupos que a pessoa vê: todos, ou os que ela cuida. */
export function useStaffGroups(me: ConsoleMe): SharedResourceState<StaffGroupView[]> {
  return useSharedResource(groups, keyOf(me, 'groups'));
}

/** Convites abertos, inclusive os que venceram sem ser aceitos (`expired`). */
export function useStaffOpenInvites(me: ConsoleMe): SharedResourceState<StaffInviteView[]> {
  return useSharedResource(invites, keyOf(me, 'invites'));
}

/** Propostas de papel esperando decisão. */
export function useStaffPendingGrants(me: ConsoleMe): SharedResourceState<StaffGrantView[]> {
  return useSharedResource(pendingGrants, keyOf(me, 'grants'));
}

/**
 * Propostas que a pessoa pode aprovar ou recusar agora (EQ9 "Para você", IN0, selo da Equipe); vazia
 * para quem não aprova.
 */
export function useStaffDecisionQueue(me: ConsoleMe): SharedResourceState<StaffGrantView[]> {
  const pending = useStaffPendingGrants(me);
  if (!staffCan(me, 'grant.approve')) {
    return { data: [], loading: false, error: null, retry: () => undefined };
  }
  return { ...pending, data: pending.data?.filter((grant) => grant.canDecide) ?? null };
}

/** Revisão de acessos (D45): a aberta ou a próxima, e quem a pessoa revisa nos grupos dela. */
export function useStaffReview(me: ConsoleMe): SharedResourceState<StaffReviewView> {
  return useSharedResource(review, keyOf(me, 'review'));
}

/** Quem ainda espera "Manter" ou "Tirar" na revisão aberta; vazia fora dela. */
export function staffReviewPending(view: StaffReviewView | null): StaffReviewItemView[] {
  if (!view?.cycle) return [];
  return view.items.filter((item) => !item.kept);
}

/** Grupos sem quem cuida que a pessoa pode resolver (Administrador de acesso e Responsável; D46). */
export function useStaffGroupsWithoutOwner(me: ConsoleMe): StaffGroupView[] {
  const groups = useStaffGroups(me).data;
  if (!staffManagesAllGroups(me)) return [];
  return groups?.filter((group) => group.ownerGap) ?? [];
}

/** Selo da Equipe (IN0, trilho): propostas para decidir, revisões pendentes e grupos sem quem cuida. */
export function useStaffTeamBadge(me: ConsoleMe): number {
  const queue = useStaffDecisionQueue(me).data?.length ?? 0;
  const ownerless = useStaffGroupsWithoutOwner(me).length;
  return queue + staffReviewPending(useStaffReview(me).data).length + ownerless;
}

/** Relê o que uma escrita mudou (desligar, propor, decidir, convidar, criar grupo, revisar). */
export function refreshStaffTeam(me: ConsoleMe, parts: StaffTeamPart[]): Promise<void> {
  const reads = parts.flatMap((part) => {
    const key = keyOf(me, part);
    return key ? [READS[part].resource.refresh(key)] : [];
  });
  return Promise.all(reads).then(() => undefined);
}
