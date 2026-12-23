import { Hourglass, Link } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAsyncData } from '../../../../../shared/hooks/useAsyncData';
import { CardRow, CardRowIcon } from '../../../../../ui/components/CardRow';
import { EmailText } from '../../../../../ui/components/EmailText';
import { ListCard } from '../../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../../ui/components/ListState';
import { SegmentedControl } from '../../../../../ui/components/SegmentedControl';
import { listStaffInvitesUseCase } from '../../../application/usecases/listStaffInvitesUseCase';
import { useStaffGroups, useStaffOpenInvites } from '../../../hooks/useStaffTeamData';
import type { ConsoleMe, StaffInviteView } from '../../../types/staffConsole';
import { formatStaffDeadline } from '../../../utils/formatStaffDeadline';
import { formatConsoleWhen } from '../../../../../shared/utils/consoleTime';
import { ConsoleNote } from '../../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { type StaffInvitesTab, staffConsolePages } from '../staffConsolePages';

/** EQ10c: abertos, aceitos e cancelados. Tocar num aberto cancela, com motivo. */
export function StaffInvitesPage({
  me,
  initialTab,
}: {
  me: ConsoleMe;
  initialTab?: StaffInvitesTab;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<StaffInvitesTab>(initialTab ?? 'pending');
  const open = useStaffOpenInvites(me);
  const openCount = open.data?.filter((invite) => invite.status === 'pending').length;
  return (
    <ConsoleScreen wide>
      <SegmentedControl
        label={t('invites.title')}
        options={[
          { value: 'pending', label: t('invites.open', { count: openCount ?? '…' }) },
          { value: 'accepted', label: t('invites.accepted') },
          { value: 'revoked', label: t('invites.revoked') },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div className="mt-4">
        {tab === 'pending' ? (
          <InviteList me={me} invites={open.data} error={open.error} onRetry={open.retry} />
        ) : (
          <ClosedInvites me={me} status={tab} />
        )}
      </div>
      <div className="mt-4">
        <ConsoleNote icon={Hourglass}>{t('invites.note')}</ConsoleNote>
      </div>
    </ConsoleScreen>
  );
}

function ClosedInvites({ me, status }: { me: ConsoleMe; status: 'accepted' | 'revoked' }) {
  const list = useAsyncData(`invites:${status}`, () => listStaffInvitesUseCase(status));
  return <InviteList me={me} invites={list.data} error={list.error} onRetry={list.reload} />;
}

function InviteList({
  me,
  invites,
  error,
  onRetry,
}: {
  me: ConsoleMe;
  invites: StaffInviteView[] | null;
  error: string | null;
  onRetry: () => void;
}) {
  const { t, i18n } = useTranslation();
  const groups = useStaffGroups(me).data ?? [];
  if (!invites && error) {
    return (
      <ListError
        message={t(`errors.${error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
        onRetry={onRetry}
      />
    );
  }
  if (!invites) return <ListLoading label={t('common.loading')} />;
  if (invites.length === 0) return <ListEmpty message={t('invites.empty')} />;

  const line = (invite: StaffInviteView) => {
    const group =
      groups.find((item) => item.id === invite.groupId)?.name ?? t(`roleNames.${invite.roleId}`);
    switch (invite.status) {
      case 'pending':
        return t('invites.expires', {
          group,
          when: formatStaffDeadline(invite.expiresAt, t, i18n.language),
        });
      case 'expired':
        return t('invites.expired', { group });
      case 'accepted':
        return t('invites.acceptedOn', {
          group,
          when: invite.acceptedAt ? formatConsoleWhen(invite.acceptedAt, t, i18n.language) : '',
        });
      case 'revoked':
        return t('invites.revokedLine', { group });
    }
  };

  return (
    <ListCard label={t('invites.title')}>
      {invites.map((invite) => (
        <CardRow
          key={invite.id}
          leading={<CardRowIcon icon={Link} />}
          title={invite.workEmail ? <EmailText email={invite.workEmail} /> : t('common.none')}
          sub={line(invite)}
          onClick={
            invite.status === 'pending'
              ? () => staffConsolePages.push({ view: 'revokeInvite', inviteId: invite.id })
              : undefined
          }
        />
      ))}
    </ListCard>
  );
}
