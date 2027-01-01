import { useTranslation } from 'react-i18next';
import { ConsoleScreen } from '../../../ui/console/ConsoleScreen';

const STEPS = ['endpoint', 'error', 'fix', 'resend'] as const;

/** Procedimento da Operação técnica quando os avisos do Stripe param (D56). */
export function StripeProcedurePage() {
  const { t } = useTranslation();
  const text = (key: string) => t(`paymentMonitor.procedure.${key}`);
  return (
    <ConsoleScreen>
      <h2 className="font-display text-heading font-bold text-ink break-words">{text('title')}</h2>
      <p className="mt-1 max-w-[65ch] text-body text-ink-muted break-words">{text('intro')}</p>
      <ol className="mt-4 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        {STEPS.map((step, index) => (
          <li key={step} className="flex flex-wrap items-start gap-x-3 gap-y-1 px-4 py-3.5">
            <span
              aria-hidden="true"
              className="min-w-5 shrink-0 text-body font-semibold text-ink-muted tabular-nums"
            >
              {index + 1}
            </span>
            {/* Com letra a 200%, o texto desce para baixo do número em vez de partir as palavras (P17). */}
            <div className="min-w-0 max-w-[65ch] grow basis-40 break-words">
              <h3 className="text-body font-semibold text-ink">{text(`steps.${step}.title`)}</h3>
              <p className="mt-0.5 text-meta text-ink-muted">{text(`steps.${step}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </ConsoleScreen>
  );
}
