import { CalendarDays, Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { LoginChoice } from '../../../shared/stores/useUIStore';

/** A escolha que espera a pessoa entrar (D56). */
export function LoginChoiceCard({ choice }: { choice: LoginChoice }) {
  const { t } = useTranslation();
  const Icon = choice.kind === 'ticket' ? Ticket : CalendarDays;
  return (
    <div className="space-y-2">
      <div className="flex items-start gap-3 rounded-card border border-line bg-surface p-4">
        <Icon size={20} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden="true" />
        <div className="min-w-0">
          <p className="break-words text-body font-semibold text-ink">{choice.title}</p>
          <p className="text-meta text-ink-muted">{choice.details}</p>
        </div>
      </div>
      <p className="text-meta text-ink-muted">{t('auth.entry.choiceKept')}</p>
    </div>
  );
}
