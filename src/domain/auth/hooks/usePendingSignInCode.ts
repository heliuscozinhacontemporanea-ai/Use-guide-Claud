import { useEffect, useState } from 'react';
import type { LoginChoice } from '../../../shared/stores/useUIStore';
import type { SignInCodeRequest } from '../types/auth';
import {
  type PendingSignInCode,
  readPendingSignInCode,
  savePendingSignInCode,
} from '../utils/pendingSignInCode';

/** O código pedido nesta folha, que sobrevive ao app recarregado. */
export function usePendingSignInCode(choice: LoginChoice | null) {
  const [pending, setPending] = useState<PendingSignInCode | null>(() => readPendingSignInCode());

  useEffect(() => {
    const mark = (sheetOpen: boolean) => {
      const saved = readPendingSignInCode();
      if (saved) savePendingSignInCode({ ...saved, sheetOpen });
    };
    mark(true);
    return () => mark(false);
  }, []);

  const keep = (next: PendingSignInCode | null) => {
    savePendingSignInCode(next);
    setPending(next);
  };

  return {
    pending,
    sent: (request: SignInCodeRequest) =>
      keep({ ...request, sentAt: Date.now(), choice, sheetOpen: true }),
    forget: () => keep(null),
  };
}
