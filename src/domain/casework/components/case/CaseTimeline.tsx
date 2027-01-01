import { useTranslation } from 'react-i18next';
import { Timeline } from '../../../../ui/components/Timeline';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import type { CaseDetail } from '../../types/casework';
import { caseHistory } from '../../utils/caseHistory';

/** O histórico do caso, do pedido à solução; nada se apaga (D54, tela 12). */
export function CaseTimeline({ supportCase }: { supportCase: CaseDetail }) {
  const { t, i18n } = useTranslation();
  return (
    <ConsoleSection title={t('casework.page.history')}>
      <Timeline
        items={caseHistory(supportCase, t, i18n.language).map(({ id, title, by, detail }) => ({
          id,
          title,
          meta: by,
          detail,
        }))}
      />
    </ConsoleSection>
  );
}
