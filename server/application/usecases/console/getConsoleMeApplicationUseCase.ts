import {
  getStaffMemberNamesUseCase,
  isFirstAccessComplete,
  listOwnStaffGroupsUseCase,
  STAFF_ONBOARDING_VERSIONS,
  type StaffActor,
  type StaffGroup,
  type StaffMember,
} from '../../../domain/staff';
import { getUserProfilesBatchUseCase } from '../../../domain/users';

/** Grupo da própria pessoa, com o nome de quem cuida dele (EN4, EN5, IN0b). */
export interface ConsoleOwnGroup {
  group: StaffGroup;
  ownerName: string | null;
}

export interface ConsoleMe {
  member: StaffMember;
  permissions: string[];
  firstAccessComplete: boolean;
  onboardingVersions: typeof STAFF_ONBOARDING_VERSIONS;
  /** As contas declaradas aparecem pelo @, como a pessoa escreveu (EN6). */
  declaredUsernames: string[];
  groups: ConsoleOwnGroup[];
}

/** "Minha conta" e o passo do primeiro acesso (EN3, EN4, EN6). */
export async function getConsoleMeApplicationUseCase(actor: StaffActor): Promise<ConsoleMe> {
  const { member } = actor;
  const [usernames, groups] = await Promise.all([
    declaredUsernamesOf(member.declaredAccountUids),
    listOwnStaffGroupsUseCase(member),
  ]);
  const ownerNames = await getStaffMemberNamesUseCase(groups.map((group) => group.ownerUid));
  return {
    member,
    permissions: [...actor.permissions].sort(),
    firstAccessComplete: isFirstAccessComplete(member, new Date()),
    onboardingVersions: STAFF_ONBOARDING_VERSIONS,
    declaredUsernames: usernames,
    groups: groups.map((group) => ({ group, ownerName: ownerNames.get(group.ownerUid) ?? null })),
  };
}

async function declaredUsernamesOf(uids: string[]): Promise<string[]> {
  if (uids.length === 0) return [];
  const profiles = await getUserProfilesBatchUseCase(uids);
  return uids
    .map((uid) => profiles[uid]?.username)
    .filter((username): username is string => typeof username === 'string');
}
