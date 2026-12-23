import { Inbox } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardRow, CardRowIcon } from '../../../ui/components/CardRow';
import { StatusText } from '../../../ui/components/StatusText';
import type { CaseRow, PurchaseRef } from '../types/casework';
import { caseTopicText } from '../utils/caseText';
import { openCasePage } from './caseworkPages';

/** Atendimento ligado a uma compra: protocolo, assunto e se ainda está aberto. */
export function CaseRowItem({ item, type }: { item: CaseRow; type: PurchaseRef['type'] }) {
  const { t } = useTranslation();
  const resolved = item.state === 'resolved';
  return (
    <CardRow
      leading={<CardRowIcon icon={Inbox} />}
      title={caseTopicText(item.topic, type, t)}
      sub={item.code}
      aside={
        <StatusText tone={resolved ? 'success' : 'warn'}>
          {t(`casework.status.${resolved ? 'resolved' : 'open'}`)}
        </StatusText>
      }
      onClick={() => openCasePage(item.id)}
    />
  );
}
