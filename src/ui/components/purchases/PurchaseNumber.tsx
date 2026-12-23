import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';

const FEEDBACK_MS = 2500;

/**
 * Número da compra, do ingresso ou do atendimento sozinho na linha, com o botão de copiar (D54). A
 * descrição de quem usa vai na linha de baixo.
 */
export function PurchaseNumber({ number, className }: { number: string; className?: string }) {
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState<'copied' | 'copyFailed' | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [feedback]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(number);
      setFeedback('copied');
    } catch {
      setFeedback('copyFailed');
    }
  };

  const Icon = feedback === 'copied' ? Check : Copy;
  return (
    // A área de toque tem 44 px; a margem negativa mantém o número junto do título e da descrição.
    <div className={cn('-my-2.5 flex flex-wrap items-center gap-x-2', className)}>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={t('purchases.number.copy', { number })}
        className="press -mx-1 min-h-11 px-1 inline-flex items-center gap-2 rounded-control text-control font-semibold text-ink tabular-nums focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        {number}
        <Icon
          size={18}
          className={feedback === 'copied' ? 'text-success' : 'text-ink-muted'}
          aria-hidden="true"
        />
      </button>
      <span
        role="status"
        className={cn('text-meta', feedback === 'copied' ? 'text-success' : 'text-warn')}
      >
        {feedback && t(`purchases.number.${feedback}`)}
      </span>
    </div>
  );
}
