import { useEffect, useRef } from 'react';
import { readPendingSignInCode, useAuthContext } from '../domain/auth';
import { useUI } from '../shared/stores/useUIStore';

/**
 * O celular recarregou o app enquanto a pessoa abria o e-mail do código: a folha volta aberta, no código
 * (D56).
 */
export function useResumeSignIn(): void {
  const { user, loading } = useAuthContext();
  const { openLoginModal, openLoginForChoice } = useUI();
  const checked = useRef(false);

  useEffect(() => {
    if (loading || checked.current) return;
    checked.current = true;
    const pending = user ? null : readPendingSignInCode();
    if (!pending?.sheetOpen) return;
    if (pending.choice) openLoginForChoice(pending.choice);
    else openLoginModal();
  }, [loading, user, openLoginModal, openLoginForChoice]);
}
