import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BUTTON_SECONDARY } from '../styles/controls';

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="glassmorphism rounded-card p-6 flex flex-col items-center text-center gap-3"
    >
      <AlertTriangle size={28} className="text-warn" aria-hidden="true" />
      <p className="text-body text-ink-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className={`${BUTTON_SECONDARY} inline-flex items-center gap-2`}
      >
        <RefreshCw size={16} aria-hidden="true" />
        {t('common.retry')}
      </button>
    </div>
  );
}
