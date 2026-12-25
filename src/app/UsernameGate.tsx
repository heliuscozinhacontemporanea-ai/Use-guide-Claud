import { UsernameOnboardingDialog, useAccount } from '../domain/user';
import { signOut } from './signOut';
import { useAccountSteps } from './useAccountSteps';

/**
 * Toda conta logada precisa de @ (D21): logo depois de criar a conta (e-mail ou Google) e para
 * contas antigas sem @, o app pede a escolha antes de seguir; no meio de uma compra, espera ela terminar
 * (D57). Junta auth e user, por isso fica no app.
 */
export function UsernameGate() {
  const { refreshProfile } = useAccount();
  const { needsUsername } = useAccountSteps();
  if (!needsUsername) return null;
  return (
    <UsernameOnboardingDialog
      onDone={() => void refreshProfile()}
      onSignOut={() => void signOut()}
    />
  );
}
