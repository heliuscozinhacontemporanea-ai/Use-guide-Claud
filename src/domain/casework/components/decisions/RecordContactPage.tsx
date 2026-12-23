import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { recordContactUseCase } from '../../application/usecases/recordContactUseCase';
import { useCaseworkStore } from '../../stores/useCaseworkStore';
import {
  CONTACT_CHANNELS,
  CONTACT_TOPICS,
  type ContactChannel,
  type ContactTopic,
  type PurchaseRow,
} from '../../types/casework';
import { caseTopicText } from '../../utils/caseText';
import { caseworkPages } from '../caseworkPages';
import { CaseDecisionPage } from './CaseDecisionPage';

/** Contato por fora do app: cria o atendimento, que é o motivo para abrir a ficha da compra (§7.10 A09). */
export function RecordContactPage({ purchase }: { purchase: PurchaseRow }) {
  const { t } = useTranslation();
  const topics = CONTACT_TOPICS.filter(
    (topic) => topic !== 'ticket_missing' || purchase.type === 'ticket_order'
  );
  return (
    <CaseDecisionPage
      title={t('casework.contact.title')}
      intro={t('casework.contact.intro')}
      groups={[
        {
          name: 'topic',
          legend: t('casework.contact.topic'),
          options: topics.map((topic) => ({
            value: topic,
            label: caseTopicText(topic, purchase.type, t),
          })),
        },
        {
          name: 'channel',
          legend: t('casework.contact.channel'),
          options: CONTACT_CHANNELS.map((channel) => ({
            value: channel,
            label: t(`casework.contact.${channel}`),
          })),
        },
      ]}
      note={{
        required: true,
        label: t('casework.contact.note'),
        placeholder: t('casework.contact.placeholder'),
      }}
      submitLabel={t('casework.contact.submit')}
      onSubmit={async ({ choices, note }) => {
        await recordContactUseCase(purchase, {
          topic: choices.topic as ContactTopic,
          channel: choices.channel as ContactChannel,
          note,
        });
        useCaseworkStore.getState().changed();
        toast.success(t('casework.contact.done'));
        caseworkPages.replace({
          view: 'record',
          purchase: { type: purchase.type, id: purchase.id },
        });
      }}
    />
  );
}
