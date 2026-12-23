import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ConsoleReadingPart } from '../../../../shared/i18n/consoleResources';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { completeStaffOnboardingStepUseCase } from '../../application/usecases/completeStaffOnboardingStepUseCase';
import { useStaffSession } from '../../context/StaffSessionContext';
import type { ConsoleMe } from '../../types/staffConsole';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { StaffReadingPart } from './StaffReadingPart';

/** EN4b: a LGPD para a equipe em partes; a última grava a conclusão da versão vigente. */
export function StaffLgpdPage({ me, onDone }: { me: ConsoleMe; onDone: () => void }) {
  const { t } = useTranslation();
  const { reloadMe } = useStaffSession();
  const [index, setIndex] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const version = me.onboardingVersions.lgpdTraining;
  const parts = t('lgpd.parts', { returnObjects: true }) as ConsoleReadingPart[];
  const total = parts.length;
  const part = parts[index];
  const last = index === total - 1;

  const go = (next: number) => {
    setIndex(next);
    // A parte nova começa do topo, logo abaixo da barra.
    requestAnimationFrame(() => heading.current?.scrollIntoView({ block: 'start' }));
  };

  const finish = async () => {
    setSending(true);
    setError(null);
    try {
      await completeStaffOnboardingStepUseCase({ step: 'lgpdTraining', version });
      await reloadMe();
      onDone();
    } catch (failure) {
      setError(stableErrorCode(failure));
    } finally {
      setSending(false);
    }
  };

  return (
    <ConsoleScreen
      footer={
        <div className="flex gap-2">
          {index > 0 && (
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label={t('lgpd.backLabel')}
              className={cn(BUTTON_SECONDARY, 'min-h-[52px] flex-1 text-base')}
            >
              {t('lgpd.back')}
            </button>
          )}
          <button
            type="button"
            onClick={() => (last ? void finish() : go(index + 1))}
            disabled={sending}
            className={cn(BUTTON_PRIMARY, 'min-h-[52px] flex-1 text-base')}
          >
            {t(last ? 'lgpd.finish' : 'lgpd.next')}
          </button>
        </div>
      }
    >
      <p className="text-caption text-ink-muted">{t('lgpd.meta', { version })}</p>
      <div
        role="progressbar"
        aria-label={t('lgpd.progress', { n: index + 1, total })}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"
      >
        <div
          className="h-full w-full origin-left rounded-full bg-accent"
          style={{ transform: `scaleX(${(index + 1) / total})` }}
        />
      </div>
      {part && (
        <StaffReadingPart
          part={part}
          title={t('lgpd.partTitle', { n: index + 1, total, title: part.title })}
          headingRef={heading}
        />
      )}
      <ConsoleFormError code={error} />
    </ConsoleScreen>
  );
}
