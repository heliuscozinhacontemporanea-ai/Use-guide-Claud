import { Loader2 } from 'lucide-react';
import { cn } from '../../../shared/utils/cn';
import { BUTTON_PRIMARY } from '../../styles/controls';

/** Quantidade e total de um lado, a próxima ação do outro. */
export function CheckoutBar({
  label,
  total,
  action,
  busy = false,
  disabled = false,
  onAction,
}: {
  label: string;
  total: string;
  action: string;
  busy?: boolean;
  disabled?: boolean;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <p className="min-w-0" aria-live="polite">
        <span className="block text-meta text-ink-muted">{label}</span>
        <span className="block text-title font-bold text-ink tabular-nums">{total}</span>
      </p>
      <button
        type="button"
        disabled={disabled || busy}
        onClick={onAction}
        className={cn(
          BUTTON_PRIMARY,
          'min-h-12 max-w-full px-5 inline-flex items-center justify-center gap-2'
        )}
      >
        {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
        {action}
      </button>
    </div>
  );
}
