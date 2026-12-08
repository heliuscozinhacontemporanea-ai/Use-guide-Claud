import {
  isFirstAccessComplete,
  STAFF_ONBOARDING_VERSIONS,
  type StaffActor,
  type StaffMember,
} from '../../../domain/staff';
import { getUserProfilesBatchUseCase } from '../../../domain/users';

export interface ConsoleMe {
  member: StaffMember;
  permissions: string[];
  firstAccessComplete: boolean;
  onboardingVersions: typeof STAFF_ONBOARDING_VERSIONS;
  /** As contas declaradas aparecem pelo @, como a pessoa escreveu (EN6). */
  declaredUsernames: string[];
}

/** "Minha conta" e o passo do primeiro acesso (EN3, EN4, EN6). */
export async function getConsoleMeApplicationUseCase(actor: StaffActor): Promise<ConsoleMe> {
  const { member } = actor;
  const profiles = member.declaredAccountUids.length
    ? await getUserProfilesBatchUseCase(member.declaredAccountUids)
    : {};
  return {
    member,
    permissions: [...actor.permissions].sort(),
    firstAccessComplete: isFirstAccessComplete(member, new Date()),
    onboardingVersions: STAFF_ONBOARDING_VERSIONS,
    declaredUsernames: member.declaredAccountUids
      .map((uid) => profiles[uid]?.username)
      .filter((username): username is string => typeof username === 'string'),
  };
}
