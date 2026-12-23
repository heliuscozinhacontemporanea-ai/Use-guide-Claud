import { useTranslation } from 'react-i18next';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import type { CaseDetail } from '../../types/casework';
import { caseHistory } from '../../utils/caseHistory';

/** O histórico do caso, do pedido à solução; nada se apaga (D54, tela 12). */
export function CaseTimeline({ supportCase }: { supportCase: CaseDetail }) {
  const { t, i18n } = useTranslation();
  const lines = caseHistory(supportCase, t, i18n.language);
  return (
    <ConsoleSection title={t('casework.page.history')}>
      <ol className="px-1">
        {lines.map((line, index) => (
          <li key={line.id} className="relative flex gap-4 pb-5 last:pb-0">
            {index < lines.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute left-[3px] top-5 bottom-0 w-px bg-line"
              />
            )}
            <span aria-hidden="true" className="mt-2 size-[7px] shrink-0 rounded-full bg-ink/40" />
            <div className="min-w-0 flex-1">
              <p className="text-body font-semibold text-ink break-words">{line.title}</p>
              <p className="text-meta text-ink-muted break-words">{line.by}</p>
              {line.detail && (
                <p className="mt-0.5 text-meta text-ink break-words">{line.detail}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </ConsoleSection>
  );
}
