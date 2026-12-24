import { useEffect } from 'react';
import { useEmailVerificationPromptOpen } from '../domain/auth';
import { useAccount } from '../domain/user';
import { useUIStore } from '../shared/stores/useUIStore';

/**
 * Passos que a conta ainda deve depois de entrar: o @ (D21), depois a confirmação do e-mail (D22). Uma
 * compra em espera só segue quando as folhas deles fecham (D56).
 */
export function useAccountSteps(): { needsUsername: boolean } {
  const { user, profile, loading } = useAccount();
  const confirmingEmail = useEmailVerificationPromptOpen();
  const setAccountStepOpen = useUIStore((state) => state.setAccountStepOpen);
  // Espera o nome do cadastro (e-mail ou Google) estar salvo: a sugestão do @ vem dele.
  const needsUsername = Boolean(
    !loading && user && !user.isAnonymous && profile?.firstName && !profile.username
  );
  const open = needsUsername || confirmingEmail;

  useEffect(() => setAccountStepOpen(open), [open, setAccountStepOpen]);

  return { needsUsername };
}
