import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ConsoleReadingPart } from '../../../../shared/i18n/consoleResources';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { completeStaffOnboardingStepUseCase } from '../../application/usecases/completeStaffOnboardingStepUseCase';
import { useStaffSession } from '../../context/StaffSessionContext';
import type { ConsoleMe } from '../../types/staffConsole';
import { StaffCheckbox } from '../fields/StaffCheckbox';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { StaffReadingPart } from './StaffReadingPart';

/** EN4a: o termo da versão vigente; aceitar grava a versão e a hora. */
export function StaffConfidentialityPage({ me, onDone }: { me: ConsoleMe; onDone: () => void }) {
  const { t } = useTranslation();
  const { reloadMe } = useStaffSession();
  const [accepted, setAccepted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const version = me.onboardingVersions.confidentiality;
  const parts = t('terms.parts', { returnObjects: true }) as ConsoleReadingPart[];

  const accept = async () => {
    setSending(true);
    setError(null);
    try {
      await completeStaffOnboardingStepUseCase({ step: 'confidentiality', version });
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
        <>
          <StaffCheckbox
            id="staff-terms-accept"
            checked={accepted}
            onChange={setAccepted}
            label={t('terms.accept')}
          />
          <button
            type="button"
            onClick={() => void accept()}
            disabled={!accepted || sending}
            className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
          >
            {t('terms.submit')}
          </button>
        </>
      }
    >
      <p className="text-caption text-ink-muted">{t('terms.version', { version })}</p>
      {parts.map((part) => (
        <StaffReadingPart key={part.title} part={part} />
      ))}
      <ConsoleFormError code={error} />
    </ConsoleScreen>
  );
}
