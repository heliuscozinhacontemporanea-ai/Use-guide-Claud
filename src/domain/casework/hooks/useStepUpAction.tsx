import { type ReactNode, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { stableErrorCode } from '../../../shared/utils/stableErrorCode';
import type { CaseworkSession } from '../types/caseworkSession';

/**
 * Roda uma decisão e, quando o servidor pede, abre a folha da senha e do código e segue sozinha depois
 * (AGENTS.md §7.10 A07). Sem `stepUp`, a decisão não pede segunda etapa.
 */
export function useStepUpAction(stepUp?: {
  Sheet: CaseworkSession['StepUpSheet'];
  description: string;
}): {
  run: (action: () => Promise<void>) => Promise<void>;
  busy: boolean;
  error: string | null;
  sheet: ReactNode;
} {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<(() => Promise<void>) | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (failure) {
      const code = stableErrorCode(failure);
      if (stepUp && code === 'STEP_UP_REQUIRED') setConfirming(() => action);
      else setError(code);
    } finally {
      setBusy(false);
    }
  };

  const sheet = stepUp && (
    <Suspense fallback={null}>
      <stepUp.Sheet
        open={confirming !== null}
        title={t('casework.stepUp.heading')}
        description={stepUp.description}
        submitLabel={t('casework.stepUp.submit')}
        onOpenChange={(open) => !open && setConfirming(null)}
        onConfirmed={async () => {
          await confirming?.();
        }}
      />
    </Suspense>
  );
  return { run, busy, error, sheet };
}
