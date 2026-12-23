import { Loader2, Send } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';
import { StatusText } from '../../../ui/components/StatusText';
import { BUTTON_PRIMARY, INPUT } from '../../../ui/styles/controls';
import { SUPPORT_MESSAGE_MAX_LENGTH } from '../types/supportCase';

/** Campo da conversa, fixo no fim da tela. O texto só sai do campo depois de enviado. */
export function SupportComposer({
  busy,
  error,
  onSend,
}: {
  busy: boolean;
  error: string | null;
  onSend: (message: string) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [text, setText] = useState('');
  const message = text.trim();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!message || busy) return;
    if (await onSend(message)) setText('');
  };

  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      className="sticky bottom-0 mt-auto space-y-2 bg-app py-2"
    >
      {error && (
        <p role="alert">
          <StatusText tone="danger">{t(error)}</StatusText>
        </p>
      )}
      <div className="flex flex-wrap items-end justify-end gap-2">
        <label htmlFor={id} className="sr-only">
          {t('supportCases.conversation.field')}
        </label>
        {/* `field-sizing` cresce com o texto; onde não existe, o campo rola por dentro. */}
        <textarea
          id={id}
          value={text}
          rows={1}
          maxLength={SUPPORT_MESSAGE_MAX_LENGTH}
          placeholder={t('supportCases.conversation.field')}
          onChange={(event) => setText(event.target.value)}
          className={cn(
            INPUT,
            'min-h-12 max-h-40 grow basis-40 resize-none rounded-card py-3 text-control field-sizing-content'
          )}
        />
        <button
          type="submit"
          disabled={!message || busy}
          aria-label={t('supportCases.conversation.send')}
          className={cn(BUTTON_PRIMARY, 'size-12 shrink-0 px-0 flex items-center justify-center')}
        >
          {busy ? (
            <Loader2 size={20} className="animate-spin" aria-hidden="true" />
          ) : (
            <Send size={20} aria-hidden="true" />
          )}
        </button>
      </div>
    </form>
  );
}
