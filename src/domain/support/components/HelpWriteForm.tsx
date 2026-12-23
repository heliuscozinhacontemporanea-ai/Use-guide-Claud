import { Loader2 } from 'lucide-react';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';
import { StatusText } from '../../../ui/components/StatusText';
import { BUTTON_PRIMARY, FIELD_LABEL, INPUT } from '../../../ui/styles/controls';
import { openSupportCaseUseCase } from '../application/usecases/openSupportCaseUseCase';
import {
  SUPPORT_MESSAGE_MAX_LENGTH,
  type SupportCase,
  type SupportRequest,
} from '../types/supportCase';
import { supportErrorKey } from '../utils/supportErrorKey';

/** A mensagem que abre o atendimento; o assunto, a compra e a causa já vão junto (D54). */
export function HelpWriteForm({
  request,
  hint,
  focus,
  onOpened,
}: {
  request: SupportRequest;
  hint?: string;
  /** Leva o cursor ao campo quando a pessoa acabou de tocar em "Falar com o atendimento". */
  focus: boolean;
  onOpened: (supportCase: SupportCase) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const message = text.trim();

  useEffect(() => {
    if (focus) field.current?.focus();
  }, [focus]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!message || sending) return;
    setSending(true);
    setError(null);
    try {
      onOpened(await openSupportCaseUseCase({ ...request, message }));
    } catch (cause: unknown) {
      setError(supportErrorKey(cause));
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-3">
      <div>
        <label htmlFor={id} className={FIELD_LABEL}>
          {t('supportCases.write.label')}
        </label>
        <textarea
          ref={field}
          id={id}
          value={text}
          rows={4}
          maxLength={SUPPORT_MESSAGE_MAX_LENGTH}
          aria-describedby={`${id}-hint`}
          onChange={(event) => setText(event.target.value)}
          className={cn(INPUT, 'py-3 text-control')}
        />
        <p id={`${id}-hint`} className="mt-1.5 px-1 text-meta text-ink-muted">
          {hint ?? t('supportCases.write.hint')}
        </p>
      </div>
      {error && (
        <p role="alert">
          <StatusText tone="danger">{t(error)}</StatusText>
        </p>
      )}
      <button
        type="submit"
        disabled={!message || sending}
        className={cn(BUTTON_PRIMARY, 'w-full min-h-12 flex items-center justify-center gap-2')}
      >
        {sending && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
        {t(sending ? 'supportCases.write.sending' : 'supportCases.write.send')}
      </button>
    </form>
  );
}
