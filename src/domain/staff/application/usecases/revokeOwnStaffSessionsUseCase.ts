import { getStaffConsoleApi, getStaffSession } from '../../factory';

/** EN6: encerra as sessões em todos os aparelhos, inclusive esta. */
export async function revokeOwnStaffSessionsUseCase(): Promise<void> {
  await getStaffConsoleApi().revokeOwnSessions();
  await getStaffSession().signOut();
}
