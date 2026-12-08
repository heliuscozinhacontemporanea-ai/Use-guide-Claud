import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { CodeBoxesInput } from '../../../../ui/components/CodeBoxesInput';
import { Dialog } from '../../../../ui/components/Dialog';
import { TextButton } from '../../../../ui/components/TextButton';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { confirmStaffSecondFactorUseCase } from '../../application/usecases/confirmStaffSecondFactorUseCase';
import type { SecondFactorMethod } from '../../types/staffSession';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { StaffFormError } from '../fields/StaffFormError';
import { StaffLostAuthenticatorPage } from './StaffLostAuthenticatorPage';

const DIGITS = '0123456789';
const CODE_LENGTH = 6;

/**
 * EN2: o código da segunda etapa em toda entrada. Folha cheia porque tem campo com teclado
 * (DESIGN.md §8, d26), e "Perdi o acesso ao app" (EN2b) entra como página dela (uma folha por vez).
 */
export function StaffSecondFactorSheet({
  method,
  onClose,
}: {
  method: SecondFactorMethod | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [lostOpen, setLostOpen] = useState(false);
  const sms = method === 'sms';

  const close = () => {
    setCode('');
    setError(null);
    setLostOpen(false);
    onClose();
  };

  const confirm = async (value: string) => {
    if (value.length !== CODE_LENGTH || sending) return;
    setSending(true);
    setError(null);
    try {
      await confirmStaffSecondFactorUseCase(value);
      close();
    } catch (failure) {
      setError(stableErrorCode(failure));
      setCode('');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog
      open={method !== null}
      onOpenChange={(open) => !open && close()}
      size="full"
      pages
      title={t(sms ? 'code.smsHeading' : 'code.heading')}
      description={t(sms ? 'code.smsIntro' : 'code.intro')}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void confirm(code);
        }}
      >
        <CodeBoxesInput
          length={CODE_LENGTH}
          alphabet={DIGITS}
          inputMode="numeric"
          value={code}
          onChange={(next) => {
            setCode(next);
            setError(null);
          }}
          onComplete={(value) => void confirm(value)}
          label={t('code.label')}
          boxLabel={(index) => t('code.digit', { n: index + 1 })}
          disabled={sending}
        />
        <StaffFormError code={error} />
        <button
          type="submit"
          disabled={sending || code.length !== CODE_LENGTH}
          className={cn(BUTTON_PRIMARY, 'mt-5 w-full min-h-[52px] text-base')}
        >
          {t('code.submit')}
        </button>
      </form>
      <div className="mt-1.5 flex justify-center">
        <TextButton tone="accent" onClick={() => setLostOpen(true)}>
          {t('code.lost')}
        </TextButton>
      </div>
      <Dialog open={lostOpen} onOpenChange={setLostOpen} size="full" title={t('lost.heading')}>
        <StaffLostAuthenticatorPage onDone={() => setLostOpen(false)} />
      </Dialog>
    </Dialog>
  );
}
