import { useEffect, useState } from 'react';
import { revealPixKeyUseCase } from '../application/usecases/revealPixKeyUseCase';
import type { RevealedPixKey } from '../types/casework';

/**
 * A chave Pix inteira, só na memória desta tela, até o tempo acabar ou a página fechar (AGENTS.md §7.6).
 * Cada `reveal` é uma leitura na Auditoria: só sai do toque da pessoa.
 */
export function useRevealedPixKey(caseId: string): {
  pixKey: RevealedPixKey | null;
  secondsLeft: number;
  reveal: () => Promise<void>;
} {
  const [shown, setShown] = useState<{ pixKey: RevealedPixKey; until: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!shown) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= shown.until) setShown(null);
    }, 1000);
    return () => clearInterval(timer);
  }, [shown]);

  return {
    pixKey: shown?.pixKey ?? null,
    secondsLeft: shown ? Math.max(0, Math.ceil((shown.until - now) / 1000)) : 0,
    reveal: async () => {
      const pixKey = await revealPixKeyUseCase(caseId);
      const start = Date.now();
      setNow(start);
      setShown({ pixKey, until: start + pixKey.visibleForSeconds * 1000 });
    },
  };
}
