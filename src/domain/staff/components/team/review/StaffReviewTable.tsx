import { useTranslation } from 'react-i18next';
import { type DataColumn, DataTable } from '../../../../../ui/components/DataTable';
import type { StaffReviewItemView } from '../../../types/staffConsole';
import { formatStaffShortDate } from '../../../utils/staffDates';
import { StaffReviewButtons } from './StaffReviewButtons';
import type { StaffReviewActions } from './useStaffReviewActions';

/** Revisão no computador (PC): as pendentes primeiro, manter ou tirar na própria linha. */
export function StaffReviewTable({
  items,
  actions,
}: {
  items: readonly StaffReviewItemView[];
  actions: StaffReviewActions;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const columns: DataColumn<StaffReviewItemView>[] = [
    {
      key: 'person',
      header: t('review.table.person'),
      cell: (item) =>
        item.ownedGroups > 0 && !item.kept ? (
          <>
            <span className="block">{actions.nameOf(item)}</span>
            <span className="block text-caption text-ink-muted">
              {t('review.ownedGroups', { count: item.ownedGroups })}
            </span>
          </>
        ) : (
          actions.nameOf(item)
        ),
      nowrap: true,
    },
    { key: 'group', header: t('review.table.group'), cell: (item) => item.groupName },
    {
      key: 'role',
      header: t('review.table.role'),
      cell: (item) => t(`roleNames.${item.roleId}`),
      nowrap: true,
    },
    {
      key: 'since',
      header: t('review.table.since'),
      cell: (item) => formatStaffShortDate(item.since, locale),
      nowrap: true,
    },
    {
      key: 'end',
      header: t('review.table.end'),
      cell: (item) => (item.endsAt ? formatStaffShortDate(item.endsAt, locale) : t('common.none')),
    },
    {
      key: 'training',
      header: t('review.table.training'),
      cell: (item) =>
        t(item.trainingCurrent ? 'review.table.trainingOk' : 'review.table.trainingMissing'),
      tone: (item) => (item.trainingCurrent ? 'success' : 'warn'),
    },
    {
      key: 'review',
      header: t('review.table.review'),
      cell: (item) => <StaffReviewButtons item={item} actions={actions} />,
      nowrap: true,
    },
  ];
  return (
    <DataTable
      label={t('review.title')}
      columns={columns}
      rows={items}
      rowKey={(item) => item.grantId}
    />
  );
}
