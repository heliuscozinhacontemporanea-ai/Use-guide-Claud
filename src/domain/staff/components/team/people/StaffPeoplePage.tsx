import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../../shared/utils/cn';
import { CardRow } from '../../../../../ui/components/CardRow';
import { LetterAvatar } from '../../../../../ui/components/LetterAvatar';
import { ListCard } from '../../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../../ui/components/ListState';
import { SegmentedControl } from '../../../../../ui/components/SegmentedControl';
import { LG_MEDIA_QUERY, useMediaQuery } from '../../../../../ui/hooks/useMediaQuery';
import { BUTTON_PRIMARY } from '../../../../../ui/styles/controls';
import { useStaffDirectory, useStaffPendingGrants } from '../../../hooks/useStaffTeamData';
import type { ConsoleMe, StaffMemberStatus } from '../../../types/staffConsole';
import { staffCan } from '../../../utils/staffCan';
import { formatStaffShortDate } from '../../../utils/staffDates';
import { staffMemberName } from '../../../utils/staffText';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { staffConsolePages } from '../staffConsolePages';
import { StaffOffboardedList } from './StaffOffboardedList';
import { StaffPeopleTable } from './StaffPeopleTable';
import { memberRolesLine, memberSince } from './staffMemberFacts';

/** EQ2: pessoas pela situação; no computador, em tabela (PC4). */
export function StaffPeoplePage({
  me,
  initialStatus = 'active',
}: {
  me: ConsoleMe;
  initialStatus?: StaffMemberStatus;
}) {
  const { t, i18n } = useTranslation();
  const wide = useMediaQuery(LG_MEDIA_QUERY);
  const [status, setStatus] = useState<StaffMemberStatus>(initialStatus);
  const directory = useStaffDirectory(me);
  const pending = useStaffPendingGrants(me).data ?? [];
  const members = directory.data ?? [];
  const count = (of: StaffMemberStatus) =>
    directory.data ? members.filter((member) => member.status === of).length : '…';
  const open = (uid: string) => staffConsolePages.push({ view: 'person', uid });
  const shown = members.filter((member) => member.status === status);

  const list = () => {
    if (status === 'offboarded') return <StaffOffboardedList onOpen={open} />;
    if (directory.loading) return <ListLoading label={t('common.loading')} />;
    if (directory.error) {
      return (
        <ListError
          message={t(`errors.${directory.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={directory.retry}
        />
      );
    }
    if (shown.length === 0) return <ListEmpty message={t('people.empty')} />;
    if (wide) return <StaffPeopleTable members={shown} onOpen={(member) => open(member.uid)} />;
    return (
      <ListCard label={t('people.title')}>
        {shown.map((member) => {
          const name = staffMemberName(member, t);
          return (
            <CardRow
              key={member.uid}
              leading={<LetterAvatar name={name} />}
              title={name}
              sub={memberRolesLine(member, pending, t)}
              aside={
                <span className="text-meta text-ink-muted">
                  {t('people.since', {
                    // A data não se parte entre linhas ("8 déc." inteiro); só a frase em volta quebra.
                    date: formatStaffShortDate(memberSince(member), i18n.language).replace(
                      /\s/g,
                      '\u00a0'
                    ),
                  })}
                </span>
              }
              onClick={() => open(member.uid)}
            />
          );
        })}
      </ListCard>
    );
  };

  return (
    <ConsoleScreen
      wide
      footer={
        staffCan(me, 'staff.invite', 'group.manage') && (
          <button
            type="button"
            onClick={() => staffConsolePages.push({ view: 'invite' })}
            className={cn(
              BUTTON_PRIMARY,
              'w-full min-h-[52px] text-base inline-flex items-center justify-center gap-2'
            )}
          >
            <UserPlus size={18} aria-hidden="true" />
            {t('people.invite')}
          </button>
        )
      }
    >
      <SegmentedControl
        label={t('people.title')}
        options={[
          { value: 'active', label: t('people.active', { count: count('active') }) },
          { value: 'onboarding', label: t('people.onboarding', { count: count('onboarding') }) },
          { value: 'offboarded', label: t('people.offboarded') },
        ]}
        value={status}
        onChange={setStatus}
      />
      <div className="mt-4">{list()}</div>
    </ConsoleScreen>
  );
}
