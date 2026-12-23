import { Pencil, TriangleAlert, UserCheck, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../../shared/utils/cn';
import { CardRow } from '../../../../../ui/components/CardRow';
import { KeyValueList } from '../../../../../ui/components/KeyValueList';
import { LetterAvatar } from '../../../../../ui/components/LetterAvatar';
import { ListCard } from '../../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../../ui/components/ListState';
import { StatusText } from '../../../../../ui/components/StatusText';
import { LG_MEDIA_QUERY, useMediaQuery } from '../../../../../ui/hooks/useMediaQuery';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../../ui/styles/controls';
import { useStaffNames } from '../../../hooks/useStaffNames';
import { useStaffDirectory, useStaffGroups } from '../../../hooks/useStaffTeamData';
import type { ConsoleMe, StaffGroupView } from '../../../types/staffConsole';
import { staffCan, staffManagesAllGroups } from '../../../utils/staffCan';
import { formatStaffShortDate } from '../../../utils/staffDates';
import { staffDestinationsText, staffLocalesText, staffMemberName } from '../../../utils/staffText';
import { ConsoleNote } from '../../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { ConsoleSection } from '../../../../../ui/console/ConsoleSection';
import { StaffPeopleTable } from '../people/StaffPeopleTable';
import { staffConsolePages } from '../staffConsolePages';
import { groupMembers, ownerGapText, ownerRoleName } from './staffGroupFacts';

/**
 * EQ5 (PC4 no computador): papel, escopo, revisão e pessoas; convidar direto para o grupo. Sem quem cuide
 * (D46), diz por quê e leva a escolher.
 */
export function StaffGroupPage({ me, groupId }: { me: ConsoleMe; groupId: string }) {
  const { t } = useTranslation();
  const groups = useStaffGroups(me);
  const group = groups.data?.find((item) => item.id === groupId);
  if (group) return <GroupDetail me={me} group={group} />;
  return (
    <ConsoleScreen>
      {groups.loading ? (
        <ListLoading label={t('common.loading')} />
      ) : (
        <ListError
          message={t(`errors.${groups.error ?? 'NOT_FOUND'}`, {
            defaultValue: t('errors.INTERNAL_ERROR'),
          })}
          onRetry={groups.retry}
        />
      )}
    </ConsoleScreen>
  );
}

function GroupDetail({ me, group }: { me: ConsoleMe; group: StaffGroupView }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const wide = useMediaQuery(LG_MEDIA_QUERY);
  const directory = useStaffDirectory(me);
  const nameOf = useStaffNames(me);
  const people = groupMembers(group, directory.data ?? []);
  const owner = directory.data?.find((member) => member.uid === group.ownerUid);
  const ownerRole = ownerRoleName(owner, t);
  const canInvite = staffCan(me, 'staff.invite', 'group.manage');
  const canEdit = staffCan(me, 'group.manage');
  const managesAll = staffManagesAllGroups(me);
  const gap = group.ownerGap ?? null;
  const canChoose = gap !== null && managesAll && canEdit;
  const openPerson = (uid: string) => staffConsolePages.push({ view: 'person', uid });

  const facts = (
    <KeyValueList
      label={t('group.roleSection')}
      items={[
        { key: 'role', label: t('group.role'), value: t(`roleNames.${group.roleId}`) },
        {
          key: 'locales',
          label: t('group.locales'),
          // Ao lado do rótulo, "todos" basta (EQ5).
          value:
            group.scope.locales.length > 0
              ? staffLocalesText(group.scope, t, locale)
              : t('group.all'),
        },
        {
          key: 'destinations',
          label: t('group.destinations'),
          value:
            group.scope.destinations.length > 0
              ? staffDestinationsText(group.scope, t, locale)
              : t('group.all'),
        },
        { key: 'review', label: t('group.review'), value: t('group.reviewValue') },
      ]}
    />
  );

  const peopleList = () => {
    if (directory.loading) return <ListLoading label={t('common.loading')} />;
    if (directory.error) {
      return (
        <ListError
          message={t(`errors.${directory.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={directory.retry}
        />
      );
    }
    if (people.length === 0) return <ListEmpty message={t('group.empty')} />;
    if (wide)
      return (
        <StaffPeopleTable
          members={people}
          groupId={group.id}
          onOpen={(member) => openPerson(member.uid)}
        />
      );
    return (
      <ListCard label={t('group.people', { count: people.length })}>
        {people.map((member) => {
          const name = staffMemberName(member, t);
          const grant = member.grants.find((item) => item.groupId === group.id);
          return (
            <CardRow
              key={member.uid}
              leading={<LetterAvatar name={name} />}
              title={name}
              sub={
                member.status === 'onboarding' || !grant
                  ? t('group.personOnboarding')
                  : grant.endsAt
                    ? t('group.personTemporary', {
                        since: formatStaffShortDate(grant.since, locale),
                        date: formatStaffShortDate(grant.endsAt, locale),
                      })
                    : t('group.personSince', { date: formatStaffShortDate(grant.since, locale) })
              }
              onClick={() => openPerson(member.uid)}
            />
          );
        })}
      </ListCard>
    );
  };

  const chooseOwner = canChoose && (
    <button
      type="button"
      onClick={() => staffConsolePages.push({ view: 'groupForm', groupId: group.id })}
      className={cn(
        BUTTON_PRIMARY,
        'w-full min-h-[52px] text-base inline-flex items-center justify-center gap-2'
      )}
    >
      <UserCheck size={18} aria-hidden="true" />
      {t('group.chooseOwner')}
    </button>
  );

  // No computador as ações ficam embaixo do papel do grupo, à esquerda (PC4); no celular, fixas embaixo.
  const buttons = (canInvite || canEdit) && (
    <div className={cn('grid gap-2', !wide && 'grid-cols-2')}>
      {canInvite && (
        <button
          type="button"
          onClick={() => staffConsolePages.push({ view: 'invite', groupId: group.id })}
          className={cn(
            BUTTON_SECONDARY,
            'min-h-[52px] text-base inline-flex items-center justify-center gap-2',
            !canEdit && !wide && 'col-span-2'
          )}
        >
          <UserPlus size={18} aria-hidden="true" />
          {t(wide ? 'group.inviteToGroup' : 'group.invite')}
        </button>
      )}
      {canEdit && (
        <button
          type="button"
          onClick={() => staffConsolePages.push({ view: 'groupForm', groupId: group.id })}
          className={cn(
            BUTTON_SECONDARY,
            'min-h-[52px] text-base inline-flex items-center justify-center gap-2',
            !canInvite && !wide && 'col-span-2'
          )}
        >
          <Pencil size={18} aria-hidden="true" />
          {t('group.edit')}
        </button>
      )}
    </div>
  );
  const actions = (chooseOwner || buttons) && (
    <div className={cn(wide ? 'mt-3 space-y-3' : 'space-y-2')}>
      {chooseOwner}
      {buttons}
    </div>
  );

  return (
    <ConsoleScreen wide footer={wide ? undefined : actions}>
      <h2 className="font-display text-heading font-bold text-ink break-words">{group.name}</h2>
      {gap ? (
        <>
          <p className="mt-1">
            <StatusText tone="warn">{t('groups.noOwner')}</StatusText>
          </p>
          <div className="mt-3">
            <ConsoleNote tone="warn" icon={TriangleAlert}>
              {ownerGapText(gap, nameOf(group.ownerUid), t, locale)}{' '}
              {t(canChoose ? 'group.gapRule' : 'group.gapRuleViewer')}
            </ConsoleNote>
          </div>
        </>
      ) : (
        <p className="mt-0.5 text-caption text-ink-muted break-words">
          {ownerRole
            ? t('group.owner', { name: nameOf(group.ownerUid), role: ownerRole })
            : t('groups.owner', { name: nameOf(group.ownerUid) })}
        </p>
      )}
      <div className="lg:mt-2 lg:grid lg:grid-cols-[340px_1fr] lg:gap-8">
        <ConsoleSection title={t('group.roleSection')} className="lg:mt-4">
          {facts}
          {wide && actions}
        </ConsoleSection>
        <ConsoleSection title={t('group.people', { count: people.length })} className="lg:mt-4">
          {peopleList()}
        </ConsoleSection>
      </div>
    </ConsoleScreen>
  );
}
