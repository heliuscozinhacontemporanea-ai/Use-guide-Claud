import { useTranslation } from 'react-i18next';
import { type DataColumn, DataTable } from '../../../../ui/components/DataTable';
import { NumberInText } from '../../../../ui/components/purchases/NumberInText';
import { StatusText } from '../../../../ui/components/StatusText';
import type { CaseSummary } from '../../types/casework';
import { caseStatus, caseTopicText } from '../../utils/caseText';
import { openCasePage } from '../caseworkPages';

/** A lista de casos no computador, em tabela como a Auditoria (DESIGN.md §12). */
export function CaseTable({ cases }: { cases: CaseSummary[] }) {
  const { t, i18n } = useTranslation();
  const columns: DataColumn<CaseSummary>[] = [
    { key: 'case', header: t('casework.list.case'), cell: (item) => item.code, nowrap: true },
    {
      key: 'topic',
      header: t('casework.list.topic'),
      cell: (item) => caseTopicText(item.topic, item.subject.type, t),
    },
    {
      key: 'purchase',
      header: t('casework.list.purchase'),
      cell: (item) => (
        <NumberInText>
          {[item.subject.title, item.subject.code].filter(Boolean).join(t('common.listSeparator'))}
        </NumberInText>
      ),
    },
    {
      key: 'queue',
      header: t('casework.list.queue'),
      cell: (item) => t(`casework.queues.${item.queue}`),
      nowrap: true,
    },
    {
      key: 'status',
      header: t('casework.list.status'),
      cell: (item) => {
        const status = caseStatus(item, t, i18n.language);
        return <StatusText tone={status.tone}>{status.text}</StatusText>;
      },
      nowrap: true,
    },
  ];
  return (
    <DataTable
      label={t('tools.casos.name')}
      columns={columns}
      rows={cases}
      rowKey={(item) => item.id}
      onOpen={(item) => openCasePage(item.id)}
    />
  );
}
