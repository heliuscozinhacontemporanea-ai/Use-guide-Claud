import { getStaffConsoleApi, getStaffSession } from '../../factory';

/** CV1: o convite cria a conta da equipe, e a pessoa entra nela para criar a senha. */
export async function acceptStaffInviteUseCase(token: string, displayName: string): Promise<void> {
  const { signInToken } = await getStaffConsoleApi().acceptInvite(token, displayName.trim());
  await getStaffSession().signInWithInviteToken(signInToken);
}
