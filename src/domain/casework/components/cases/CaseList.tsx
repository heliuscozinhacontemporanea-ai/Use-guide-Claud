import { useTranslation } from 'react-i18next';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { StatusText } from '../../../../ui/components/StatusText';
import type { CaseSummary } from '../../types/casework';
import { caseStatus, caseTopicText } from '../../utils/caseText';
import { openCasePage } from '../caseworkPages';
import { TOPIC_ICON } from '../topicIcon';

/** Um caso por linha: assunto, protocolo e compra, e o prazo ou quem se espera. */
export function CaseList({ cases, label }: { cases: CaseSummary[]; label: string }) {
  const { t, i18n } = useTranslation();
  return (
    <ListCard label={label}>
      {cases.map((item) => {
        const status = caseStatus(item, t, i18n.language);
        return (
          <CardRow
            key={item.id}
            leading={<CardRowIcon icon={TOPIC_ICON[item.topic]} />}
            title={caseTopicText(item.topic, item.subject.type, t)}
            sub={
              <>
                <span className="block">
                  {[item.code, item.subject.title].join(t('common.listSeparator'))}
                </span>
                <StatusText tone={status.tone} className="mt-0.5">
                  {status.text}
                </StatusText>
              </>
            }
            onClick={() => openCasePage(item.id)}
          />
        );
      })}
    </ListCard>
  );
}
