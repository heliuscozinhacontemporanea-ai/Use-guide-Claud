import { useTranslation } from 'react-i18next';
import { type PurchaseRow, RECORD_READ_REASONS, type RecordReadReason } from '../../types/casework';
import { caseworkPages } from '../caseworkPages';
import { CaseDecisionPage } from './CaseDecisionPage';

/** Ficha de uma compra sem atendimento: só com motivo, que fica na Auditoria (§7.10 A09). */
export function OpenRecordReasonPage({ purchase }: { purchase: PurchaseRow }) {
  const { t } = useTranslation();
  return (
    <CaseDecisionPage
      title={t('casework.openReason.title')}
      intro={t('casework.openReason.intro')}
      groups={[
        {
          name: 'reason',
          legend: t('common.reason'),
          options: RECORD_READ_REASONS.map((reason) => ({
            value: reason,
            label: t(`casework.recordReasons.${reason}`),
          })),
        },
      ]}
      note={null}
      submitLabel={t('casework.openReason.submit')}
      onSubmit={async ({ choices }) => {
        caseworkPages.replace({
          view: 'record',
          purchase: { type: purchase.type, id: purchase.id },
          reason: choices.reason as RecordReadReason,
        });
      }}
    />
  );
}
