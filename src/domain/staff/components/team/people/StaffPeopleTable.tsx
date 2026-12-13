import { useTranslation } from 'react-i18next';
import { type DataColumn, DataTable } from '../../../../../ui/components/DataTable';
import type { StaffMemberView } from '../../../types/staffConsole';
import {
  formatStaffMonth,
  formatStaffMonthName,
  formatStaffShortDate,
} from '../../../utils/staffDates';
import { staffMemberName } from '../../../utils/staffText';
import {
  type MemberReviewState,
  memberEndsAt,
  memberLgpdUntil,
  memberReviewState,
  memberSince,
  memberStatusTone,
  memberTrainingsDone,
} from './staffMemberFacts';

/**
 * Pessoas em tabela no computador (PC4): situação, fim do acesso temporário, revisão, termo, LGPD e
 * treinamento lado a lado. Dentro de um grupo, o fim e a revisão são os do papel desse grupo.
 */
export function StaffPeopleTable({
  members,
  groupId,
  onOpen,
}: {
  members: readonly StaffMemberView[];
  groupId?: string;
  onOpen: (member: StaffMemberView) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const none = t('common.none');
  const now = new Date();
  const review = (m: StaffMemberView) => memberReviewState(m, now, groupId);
  const reviewText = (state: MemberReviewState | null) => {
    if (!state) return none;
    if (state.kind === 'pending') return t('peopleTable.reviewPending');
    if (state.kind === 'kept') {
      return t('peopleTable.reviewKept', { date: formatStaffShortDate(state.at, locale) });
    }
    return formatStaffMonthName(state.opensAt, locale);
  };
  const columns: DataColumn<StaffMemberView>[] = [
    {
      key: 'person',
      header: t('peopleTable.person'),
      cell: (m) => staffMemberName(m, t),
      nowrap: true,
    },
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
      nowrap: true,
    },
    {
      key: 'end',
      header: t('peopleTable.end'),
      cell: (m) => {
        const end = memberEndsAt(m, groupId);
        return end ? formatStaffShortDate(end, locale) : none;
      },
    },
    {
      key: 'review',
      header: t('peopleTable.review'),
      cell: (m) => reviewText(review(m)),
      tone: (m) => {
        const kind = review(m)?.kind;
        return kind === 'pending' ? 'warn' : kind === 'kept' ? 'success' : undefined;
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
