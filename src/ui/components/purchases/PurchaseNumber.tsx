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
    <div className={cn('flex flex-wrap items-center gap-x-2', className)}>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={t('purchases.number.copy', { number })}
        // A área de toque (44 px) passa da linha do número sem afastar o título nem a descrição.
        className="press relative inline-flex items-center gap-2 rounded-control text-left text-control font-semibold text-ink tabular-nums after:absolute after:-inset-x-2 after:-inset-y-[12px] focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        {number}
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
        {feedback && t(`purchases.number.${feedback}`)}
      </span>
    </div>
  );
}
