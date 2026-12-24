import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useUIStore } from '../../shared/stores/useUIStore';
import { dropKeptChoice, keepChoice, readKeptChoice } from '../../shared/utils/keptChoice';
import { SHEET_SWAP_MS } from '../motion/tokens';

/** O que a pessoa tocou antes de precisar entrar. */
export type LoginReason = 'pay' | 'promo';

/**
 * Entrar só na hora de pagar (D56): guarda a escolha, espera a folha de acesso (e o que a conta nova
 * ainda pede) fechar e segue de onde a pessoa estava. `kept` é a escolha de antes de o app recarregar no
 * meio da entrada.
 */
export function useLoginToPay<Choice>({
  scope,
  isAuthenticated,
  resume,
}: {
  scope: string;
  isAuthenticated: boolean;
  resume: (reason: LoginReason) => void;
}) {
  const [kept] = useState(() => readKeptChoice<Choice>(scope));
  const busy = useUIStore((state) => state.isLoginModalOpen || state.accountStepOpen);
  const waiting = useRef<LoginReason | null>(null);

  useEffect(() => {
    if (isAuthenticated) dropKeptChoice(scope);
  }, [isAuthenticated, scope]);

  const settle = useEffectEvent(() => {
    const reason = waiting.current;
    waiting.current = null;
    if (reason && isAuthenticated) resume(reason);
  });
  // Conta sem @ ou e-mail por confirmar abre outra folha logo depois desta: o prazo recomeça.
  // biome-ignore lint/correctness/useExhaustiveDependencies: entrar também recomeça o prazo.
  useEffect(() => {
    if (busy || !waiting.current) return;
    const timer = setTimeout(() => settle(), SHEET_SWAP_MS);
    return () => clearTimeout(timer);
  }, [busy, isAuthenticated]);

  return {
    kept,
    ask: (reason: LoginReason, choice: Choice, openLogin: () => void) => {
      keepChoice(scope, choice);
      waiting.current = reason;
      openLogin();
    },
  };
}
