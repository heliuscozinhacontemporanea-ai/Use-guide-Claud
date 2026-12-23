import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { CodeBoxesInput } from '../../../../ui/components/CodeBoxesInput';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';

const DIGITS = '0123456789';
const CODE_LENGTH = 6;

/**
 * Código de 6 números da segunda etapa (EN2, EQ9c): envia sozinho ao completar e limpa as caixas
 * quando o código não vale.
 */
export function StaffCodeForm({
  submitLabel,
  onConfirm,
}: {
  submitLabel: string;
  onConfirm: (code: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const confirm = async (value: string) => {
    if (value.length !== CODE_LENGTH || sending) return;
    setSending(true);
    setError(null);
    try {
      await onConfirm(value);
    } catch (failure) {
      setError(stableErrorCode(failure));
      setCode('');
    } finally {
      setSending(false);
    }
  };

  return (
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
      <ConsoleFormError code={error} />
      <button
        type="submit"
        disabled={sending || code.length !== CODE_LENGTH}
        className={cn(BUTTON_PRIMARY, 'mt-5 w-full min-h-[52px] text-base')}
      >
        {submitLabel}
      </button>
    </form>
  );
}
