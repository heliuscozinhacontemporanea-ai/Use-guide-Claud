import { Hourglass, KeyRound, UserMinus } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAsyncData } from '../../../../../shared/hooks/useAsyncData';
import { cn } from '../../../../../shared/utils/cn';
import { CardRow, CardRowIcon } from '../../../../../ui/components/CardRow';
import { EmailText } from '../../../../../ui/components/EmailText';
import { KeyValueList } from '../../../../../ui/components/KeyValueList';
import { LetterAvatar } from '../../../../../ui/components/LetterAvatar';
import { ListCard } from '../../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../../ui/components/ListState';
import { StatusText } from '../../../../../ui/components/StatusText';
import { TextButton } from '../../../../../ui/components/TextButton';
import { BUTTON_DANGER, BUTTON_SECONDARY } from '../../../../../ui/styles/controls';
import { getStaffMemberUseCase } from '../../../application/usecases/getStaffMemberUseCase';
import { useStaffNames } from '../../../hooks/useStaffNames';
import {
  useStaffDirectory,
  useStaffGroups,
  useStaffPendingGrants,
} from '../../../hooks/useStaffTeamData';
import type { ConsoleMe, StaffMemberView } from '../../../types/staffConsole';
import { staffCan } from '../../../utils/staffCan';
import { formatStaffDate, formatStaffMonth, formatStaffShortDate } from '../../../utils/staffDates';
import { joinStaffList, staffMemberName } from '../../../utils/staffText';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { ConsoleSection } from '../../../../../ui/console/ConsoleSection';
import { staffConsolePages } from '../staffConsolePages';
import { memberLgpdUntil, memberStatusTone } from './staffMemberFacts';

/**
 * A pessoa vem da equipe já carregada; desligada (fora dela), é lida pelo uid. O servidor confere a
 * permissão de cada leitura.
 */
function useMember(me: ConsoleMe, uid: string) {
  const directory = useStaffDirectory(me);
  const listed = directory.data?.find((member) => member.uid === uid) ?? null;
  const direct = useAsyncData(listed || directory.loading ? null : `member:${uid}`, () =>
    getStaffMemberUseCase(uid)
  );
  if (listed) return { member: listed, loading: false, error: null, retry: directory.retry };
  return {
    member: direct.data,
    loading: directory.loading || direct.loading,
    error: direct.error,
    retry: direct.reload,
  };
}

/**
 * EQ3: situação, termo, treinamentos, contas declaradas, grupos de que cuida (D46) e papéis; propor papel
 * e desligar.
 */
export function StaffPersonPage({ me, uid }: { me: ConsoleMe; uid: string }) {
  const { t } = useTranslation();
  const { member, loading, error, retry } = useMember(me, uid);
  if (loading)
    return (
      <PersonFrame>
        <ListLoading label={t('common.loading')} />
      </PersonFrame>
    );
  if (!member) {
    return (
      <PersonFrame>
        <ListError
          message={t(`errors.${error ?? 'NOT_FOUND'}`, {
            defaultValue: t('errors.INTERNAL_ERROR'),
          })}
          onRetry={retry}
        />
      </PersonFrame>
    );
  }
  return <PersonDetail me={me} member={member} />;
}

function PersonFrame({ children }: { children: ReactNode }) {
  return <ConsoleScreen>{children}</ConsoleScreen>;
}

function PersonDetail({ me, member }: { me: ConsoleMe; member: StaffMemberView }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const nameOf = useStaffNames(me);
  const groups = useStaffGroups(me).data ?? [];
  const pending = (useStaffPendingGrants(me).data ?? []).filter(
    (grant) => grant.uid === member.uid
  );
  const name = staffMemberName(member, t);
  const groupName = (id: string) =>
    groups.find((group) => group.id === id)?.name ?? t('common.none');
  const self = member.uid === me.member.uid;
  const inTeam = member.status !== 'offboarded';
  const lgpdUntil = memberLgpdUntil(member);
  // Grupo sem quem cuida (`ownerGap`) não conta: a pessoa não pode mais cuidar dele.
  const owned = groups.filter((group) => group.ownerUid === member.uid && !group.ownerGap);
  const { onboarding } = member;

  const canPropose = inTeam && !self && !member.isOwner && staffCan(me, 'grant.request');
  const canOffboard = inTeam && !self && !member.isOwner && staffCan(me, 'staff.offboard');
  const canEnd = !self && staffCan(me, 'group.manage', 'grant.request');

  const footer = (canPropose || canOffboard) && (
    <div className="grid grid-cols-2 gap-2">
      {canPropose && (
        <button
          type="button"
          onClick={() => staffConsolePages.push({ view: 'propose', uid: member.uid, name })}
          className={cn(
            BUTTON_SECONDARY,
            'min-h-[52px] text-base inline-flex items-center justify-center gap-2',
            !canOffboard && 'col-span-2'
          )}
        >
          <KeyRound size={18} aria-hidden="true" />
          {t('person.propose')}
        </button>
      )}
      {canOffboard && (
        <button
          type="button"
          onClick={() => staffConsolePages.push({ view: 'offboard', uid: member.uid, name })}
          className={cn(
            BUTTON_DANGER,
            'min-h-[52px] text-base inline-flex items-center justify-center gap-2',
            !canPropose && 'col-span-2'
          )}
        >
          <UserMinus size={18} aria-hidden="true" />
          {t('person.offboard')}
        </button>
      )}
    </div>
  );

  return (
    <ConsoleScreen footer={footer}>
      <div className="flex items-center gap-3">
        <LetterAvatar name={member.displayName} size="lg" />
        <div className="min-w-0">
          <h2 className="font-display text-heading font-bold text-ink break-words">{name}</h2>
          {member.workEmail && (
            <p className="text-meta text-ink-muted break-words">
              <EmailText email={member.workEmail} />
            </p>
          )}
        </div>
      </div>
      <div className="mt-4">
        <KeyValueList
          label={t('person.title')}
          items={[
            {
              key: 'status',
              label: t('person.status'),
              value: t(`statuses.${member.status}`),
              tone: memberStatusTone(member.status),
            },
            {
              key: 'invitedBy',
              label: t('person.invitedBy'),
              value: member.invitedBy ? nameOf(member.invitedBy) : t('common.none'),
            },
            {
              key: 'terms',
              label: t('person.terms'),
              value:
                onboarding.confidentialityVersion && onboarding.confidentialityAcceptedAt
                  ? t('person.termsValue', {
                      version: onboarding.confidentialityVersion,
                      date: formatStaffDate(onboarding.confidentialityAcceptedAt, locale),
                    })
                  : t('person.missing'),
              tone: onboarding.confidentialityVersion ? undefined : 'warn',
            },
            {
              key: 'lgpd',
              label: t('person.lgpd'),
              value: lgpdUntil
                ? t('person.lgpdValue', { date: formatStaffMonth(lgpdUntil, locale) })
                : t('person.missing'),
              tone: lgpdUntil ? undefined : 'warn',
            },
            {
              key: 'declared',
              label: t('person.declared'),
              value: String(member.declaredAccounts),
            },
            ...(owned.length > 0
              ? [
                  {
                    key: 'ownedGroups',
                    label: t('person.ownedGroups'),
                    value: joinStaffList(
                      owned.map((group) => group.name),
                      locale
                    ),
                  },
                ]
              : []),
          ]}
        />
      </div>
      <ConsoleSection title={t('person.roles')}>
        {member.isOwner ? (
          <ListCard>
            <CardRow leading={<CardRowIcon icon={KeyRound} />} title={t('ownerRole')} />
          </ListCard>
        ) : member.grants.length + pending.length === 0 ? (
          <ListEmpty message={t('person.noRoles')} />
        ) : (
          <ListCard label={t('person.roles')}>
            {member.grants.map((grant) => {
              const role = t(`roleNames.${grant.roleId}`);
              const group = groupName(grant.groupId);
              return (
                <CardRow
                  key={grant.grantId}
                  leading={<CardRowIcon icon={KeyRound} />}
                  title={role}
                  sub={
                    grant.endsAt
                      ? t('person.roleLineTemporary', {
                          group,
                          date: formatStaffShortDate(grant.endsAt, locale),
                        })
                      : t('person.roleLine', {
                          group,
                          date: formatStaffShortDate(grant.since, locale),
                        })
                  }
                  aside={
                    canEnd && (
                      <TextButton
                        tone="danger"
                        aria-label={t('person.endLabel', { role })}
                        onClick={() =>
                          staffConsolePages.push({
                            view: 'endRole',
                            uid: member.uid,
                            name,
                            grantId: grant.grantId,
                            roleId: grant.roleId,
                            group,
                          })
                        }
                      >
                        {t('person.end')}
                      </TextButton>
                    )
                  }
                />
              );
            })}
            {pending.map((grant) => (
              <CardRow
                key={grant.id}
                leading={<CardRowIcon icon={Hourglass} />}
                title={t(`roleNames.${grant.roleId}`)}
                sub={t('person.pendingLine', { name: nameOf(grant.proposedBy) })}
                aside={<StatusText tone="warn">{t('person.pending')}</StatusText>}
                onClick={
                  grant.canDecide
                    ? () => staffConsolePages.push({ view: 'decide', grantId: grant.id })
                    : undefined
                }
              />
            ))}
          </ListCard>
        )}
      </ConsoleSection>
    </ConsoleScreen>
  );
}
