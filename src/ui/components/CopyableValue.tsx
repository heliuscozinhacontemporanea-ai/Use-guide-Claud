import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../shared/utils/cn';

const FEEDBACK_MS = 2500;

/** Valor sozinho na linha, com o botão de copiar e o aviso de copiado. `copyLabel` diz o que se copia. */
export function CopyableValue({
  value,
  copyLabel,
  copiedLabel,
  className,
}: {
  value: string;
  copyLabel: string;
  copiedLabel: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState<'copied' | 'copyFailed' | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [feedback]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback('copied');
    } catch {
      setFeedback('copyFailed');
    }
  };

  const Icon = feedback === 'copied' ? Check : Copy;
  return (
    <div className={cn('flex flex-wrap items-center gap-x-2', className)}>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={copyLabel}
        // A área de toque (44 px) passa da linha do valor sem afastar o que está em volta.
        className="press relative inline-flex max-w-full items-center gap-2 rounded-control text-left [overflow-wrap:anywhere] text-control font-semibold text-ink tabular-nums after:absolute after:-inset-x-2 after:-inset-y-[12px] focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        {value}
        <Icon
          size={18}
          className={cn('shrink-0', feedback === 'copied' ? 'text-success' : 'text-ink-muted')}
          aria-hidden="true"
        />
      </button>
      <span
        role="status"
        className={cn('text-meta', feedback === 'copied' ? 'text-success' : 'text-warn')}
      >
        {feedback && (feedback === 'copied' ? copiedLabel : t('purchases.number.copyFailed'))}
      </span>
    </div>
  );
}
