import { useTranslation } from 'react-i18next';
import { type DataColumn, DataTable } from '../../../../../ui/components/DataTable';
import type { StaffMemberView } from '../../../types/staffConsole';
import { formatStaffMonth, formatStaffShortDate } from '../../../utils/staffDates';
import { staffMemberName } from '../../../utils/staffText';
import {
  memberGrantsUntil,
  memberLgpdUntil,
  memberSince,
  memberStatusTone,
  memberTrainingsDone,
} from './staffMemberFacts';

/** Pessoas em tabela no computador (PC4): situação, prazos, termo, LGPD e treinamento lado a lado. */
export function StaffPeopleTable({
  members,
  onOpen,
}: {
  members: readonly StaffMemberView[];
  onOpen: (member: StaffMemberView) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const none = t('common.none');
  const columns: DataColumn<StaffMemberView>[] = [
    { key: 'person', header: t('peopleTable.person'), cell: (m) => staffMemberName(m, t) },
    {
      key: 'status',
      header: t('peopleTable.status'),
      cell: (m) => t(`statuses.${m.status}`),
      tone: (m) => memberStatusTone(m.status),
    },
    {
      key: 'since',
      header: t('peopleTable.since'),
      cell: (m) => formatStaffShortDate(memberSince(m), locale),
    },
    {
      key: 'expires',
      header: t('peopleTable.expires'),
      cell: (m) => {
        const until = memberGrantsUntil(m);
        return until ? formatStaffShortDate(until, locale) : none;
      },
    },
    {
      key: 'terms',
      header: t('peopleTable.terms'),
      cell: (m) =>
        m.onboarding.confidentialityVersion
          ? t('peopleTable.version', { version: m.onboarding.confidentialityVersion })
          : t('peopleTable.missing'),
      tone: (m) => (m.onboarding.confidentialityVersion ? undefined : 'warn'),
    },
    {
      key: 'lgpd',
      header: t('peopleTable.lgpd'),
      cell: (m) => {
        const until = memberLgpdUntil(m);
        return until
          ? t('person.lgpdValue', { date: formatStaffMonth(until, locale) })
          : t('peopleTable.missing');
      },
      tone: (m) => (memberLgpdUntil(m) ? undefined : 'warn'),
    },
    {
      key: 'training',
      header: t('peopleTable.training'),
      cell: (m) => {
        const done = memberTrainingsDone(m);
        if (done === null) return none;
        return t(done ? 'peopleTable.done' : 'peopleTable.missing');
      },
      tone: (m) => {
        const done = memberTrainingsDone(m);
        return done === null ? undefined : done ? 'success' : 'warn';
      },
    },
  ];
  return (
    <DataTable
      label={t('people.title')}
      columns={columns}
      rows={members}
      rowKey={(m) => m.uid}
      onOpen={onOpen}
    />
  );
}
