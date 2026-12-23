import { LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAsyncData } from '../../../../../shared/hooks/useAsyncData';
import { CardRow } from '../../../../../ui/components/CardRow';
import { LetterAvatar } from '../../../../../ui/components/LetterAvatar';
import { ListCard } from '../../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../../ui/components/ListState';
import { SegmentedControl } from '../../../../../ui/components/SegmentedControl';
import { StatusText } from '../../../../../ui/components/StatusText';
import { listStaffGrantsUseCase } from '../../../application/usecases/listStaffGrantsUseCase';
import { useStaffNames } from '../../../hooks/useStaffNames';
import { useStaffDecisionQueue } from '../../../hooks/useStaffTeamData';
import type { ConsoleMe, StaffGrantView } from '../../../types/staffConsole';
import { formatStaffDeadline } from '../../../utils/formatStaffDeadline';
import { staffCan } from '../../../utils/staffCan';
import { formatStaffShortDate } from '../../../utils/staffDates';
import { ConsoleNote } from '../../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { type StaffGrantsTab, staffConsolePages } from '../staffConsolePages';

const ENDED = ['rejected', 'revoked', 'expired'] as const;

/** Mais recente primeiro: quando terminou, ou quando foi proposta. */
const endedAt = (grant: StaffGrantView) =>
  grant.endedAt ?? grant.decidedAt ?? grant.approvalDeadline ?? grant.proposedAt;

/** Um filtro por vez no servidor: as encerradas são três leituras juntas. */
async function listEndedGrants(): Promise<StaffGrantView[]> {
  const lists = await Promise.all(ENDED.map((status) => listStaffGrantsUseCase({ status })));
  return lists.flat().sort((a, b) => endedAt(b).localeCompare(endedAt(a)));
}

/** EQ9: concessões da camada 2 em diante esperam outra pessoa (§7.11). */
export function StaffGrantsPage({
  me,
  initialTab,
}: {
  me: ConsoleMe;
  initialTab?: StaffGrantsTab;
}) {
  const { t } = useTranslation();
  const canApprove = staffCan(me, 'grant.approve');
  const [tab, setTab] = useState<StaffGrantsTab>(initialTab ?? (canApprove ? 'forYou' : 'active'));
  const queue = useStaffDecisionQueue(me);
  const options = [
    ...(canApprove
      ? [
          {
            value: 'forYou' as const,
            label: t('grants.forYou', { count: queue.data?.length ?? '…' }),
          },
        ]
      : []),
    { value: 'active' as const, label: t('grants.active') },
    { value: 'ended' as const, label: t('grants.ended') },
  ];
  return (
    <ConsoleScreen wide>
      <SegmentedControl label={t('grants.title')} options={options} value={tab} onChange={setTab} />
      <div className="mt-4">
        {tab === 'forYou' ? <ForYou me={me} /> : <Listed me={me} tab={tab} />}
      </div>
      <div className="mt-4">
        <ConsoleNote icon={LockKeyhole}>{t('grants.note')}</ConsoleNote>
      </div>
    </ConsoleScreen>
  );
}

function ForYou({ me }: { me: ConsoleMe }) {
  const { t, i18n } = useTranslation();
  const queue = useStaffDecisionQueue(me);
  const nameOf = useStaffNames(me);
  if (queue.loading) return <ListLoading label={t('common.loading')} />;
  if (queue.error) {
    return (
      <ListError
        message={t(`errors.${queue.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
        onRetry={queue.retry}
      />
    );
  }
  const grants = queue.data ?? [];
  if (grants.length === 0) return <ListEmpty message={t('grants.empty')} />;
  return (
    <ListCard label={t('grants.title')}>
      {grants.map((grant) => {
        const name = nameOf(grant.uid);
        return (
          <CardRow
            key={grant.id}
            leading={<LetterAvatar name={name} />}
            title={name}
            sub={t('grants.pendingLine', {
              role: t(`roleNames.${grant.roleId}`),
              name: nameOf(grant.proposedBy),
            })}
            aside={
              grant.approvalDeadline && (
                <StatusText tone="warn" className="shrink-0">
                  {t('grants.expiresIn', {
                    when: formatStaffDeadline(grant.approvalDeadline, t, i18n.language),
                  })}
                </StatusText>
              )
            }
            onClick={() => staffConsolePages.push({ view: 'decide', grantId: grant.id })}
          />
        );
      })}
    </ListCard>
  );
}

function Listed({ me, tab }: { me: ConsoleMe; tab: 'active' | 'ended' }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const nameOf = useStaffNames(me);
  // Desde quando vale; o temporário mostra até quando (D45).
  const activeLine = (grant: StaffGrantView) => {
    const role = t(`roleNames.${grant.roleId}`);
    return grant.endsAt
      ? t('grants.activeLineTemporary', { role, date: formatStaffShortDate(grant.endsAt, locale) })
      : t('grants.activeLine', {
          role,
          date: formatStaffShortDate(grant.decidedAt ?? grant.proposedAt, locale),
        });
  };
  const endedLine = (grant: StaffGrantView) =>
    t('grants.endedLine', {
      role: t(`roleNames.${grant.roleId}`),
      status: t(`grants.endedStatus.${grant.status}`, { defaultValue: grant.status }),
    });
  const list = useAsyncData(`grants:${tab}`, () =>
    tab === 'active' ? listStaffGrantsUseCase({ status: 'active' }) : listEndedGrants()
  );
  if (list.loading) return <ListLoading label={t('common.loading')} />;
  if (!list.data) {
    return (
      <ListError
        message={t(`errors.${list.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
        onRetry={list.reload}
      />
    );
  }
  if (list.data.length === 0) return <ListEmpty message={t('grants.empty')} />;
  return (
    <ListCard label={t('grants.title')}>
      {list.data.map((grant) => {
        const name = nameOf(grant.uid);
        const sub = grant.status === 'active' ? activeLine(grant) : endedLine(grant);
        return (
          <CardRow
            key={grant.id}
            leading={<LetterAvatar name={name} />}
            title={name}
            sub={sub}
            onClick={() => staffConsolePages.push({ view: 'person', uid: grant.uid })}
          />
        );
      })}
    </ListCard>
  );
}
