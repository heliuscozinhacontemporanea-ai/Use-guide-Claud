import { MessageSquareText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardRow, CardRowIcon } from '../../../ui/components/CardRow';
import { StatusText, type StatusTone } from '../../../ui/components/StatusText';
import type { SupportCase } from '../types/supportCase';
import { topicLabelKey } from '../utils/topicLabel';

const TONE: Record<SupportCase['progress'], StatusTone> = {
  received: 'info',
  answered: 'success',
  resolved: 'muted',
};

/** Linha de um atendimento: assunto, protocolo e andamento. Fora da compra, mostra também de qual é. */
export function SupportCaseRow({
  supportCase,
  showSubject = false,
  onOpen,
}: {
  supportCase: SupportCase;
  showSubject?: boolean;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const { code, progress, subject, topic, returnRequest } = supportCase;
  return (
    <CardRow
      leading={<CardRowIcon icon={MessageSquareText} warn={returnRequest?.open} />}
      title={t(returnRequest ? 'supportCases.giveBack.title' : topicLabelKey(topic, subject.type))}
      sub={
        <>
          {showSubject && <span className="block">{subject.title}</span>}
          <span className="block">{code}</span>
        </>
      }
      aside={
        <StatusText tone={TONE[progress]}>{t(`supportCases.progress.${progress}`)}</StatusText>
      }
      onClick={onOpen}
    />
  );
}
