import { ClipboardCheck, Hourglass, Link, ListChecks, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { ListError, ListLoading } from '../../../../ui/components/ListState';
import { StatTile } from '../../../../ui/components/StatTile';
import { StatusText } from '../../../../ui/components/StatusText';
import { useStaffNames } from '../../hooks/useStaffNames';
import {
  useStaffDecisionQueue,
  useStaffDirectory,
  useStaffGroups,
  useStaffGroupsWithoutOwner,
  useStaffOpenInvites,
  useStaffReview,
} from '../../hooks/useStaffTeamData';
import type { ConsoleMe, StaffGroupView, StaffReviewView } from '../../types/staffConsole';
import { formatStaffDeadline } from '../../utils/formatStaffDeadline';
import { staffCan } from '../../utils/staffCan';
import { reviewCounts, reviewEndsWhen } from '../../utils/staffReviewText';
import { joinStaffList } from '../../utils/staffText';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import { groupsWithoutOwner } from '../team/groups/staffGroupFacts';
import { CountBadge } from '../../../../ui/console/CountBadge';
import { openStaffConsolePage } from '../team/staffConsolePages';
import { StaffAccessCard } from './StaffAccessCard';
import { StaffHomeEmpty } from './StaffHomeEmpty';
import { grantsLine, onboardingLine } from './staffHomeLines';

/** Até três papéis cabem na linha de apoio do ladrilho de grupos. */
const GROUP_NAMES_MAX = 3;

/**
 * Início da fase 0 (IN0, IN0b; PC0 em duas colunas no computador): o que pede a pessoa agora (grupo sem
 * quem cuida, revisão de acessos, aprovações, convites e primeiro acesso) e o tamanho da equipe; quem
 * não vê a equipe vê o próprio acesso.
 */
export function StaffHomeContent({
  me,
  wide,
  onOpenAccount,
  casework,
}: {
  me: ConsoleMe;
  wide: boolean;
  onOpenAccount: () => void;
  /** Linha dos casos com a pessoa, montada pela casca; sem ela, a lista fica só com a equipe. */
  casework?: ReactNode;
}) {
  const { t } = useTranslation();
  const team = staffCan(me, 'staff.read');
  return (
    <div className={cn(wide && 'grid grid-cols-2 gap-x-8')}>
      <ConsoleSection title={t('home.forYou')} className={cn(wide && 'mt-0')}>
        {team ? (
          <ForYou me={me} casework={casework} />
        ) : casework ? (
          <ListCard label={t('home.forYou')}>{casework}</ListCard>
        ) : (
          <StaffHomeEmpty />
        )}
      </ConsoleSection>
      {team ? (
        <ConsoleSection title={t('home.team')} className={cn(wide && 'mt-0')}>
          <TeamTiles me={me} />
        </ConsoleSection>
      ) : (
        <ConsoleSection title={t('home.access')} className={cn(wide && 'mt-0')}>
          <StaffAccessCard me={me} onOpen={onOpenAccount} />
        </ConsoleSection>
      )}
    </div>
  );
}

function ForYou({ me, casework }: { me: ConsoleMe; casework?: ReactNode }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const nameOf = useStaffNames(me);
  const directory = useStaffDirectory(me);
  const queue = useStaffDecisionQueue(me);
  const invites = useStaffOpenInvites(me);
  const review = useStaffReview(me).data;
  const ownerless = useStaffGroupsWithoutOwner(me);
  const failed = directory.error ?? queue.error ?? invites.error;
  if (failed) {
    return (
      <ListError
        message={t(`errors.${failed}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
        onRetry={() => {
          directory.retry();
          queue.retry();
          invites.retry();
        }}
      />
    );
  }
  if (directory.loading || queue.loading || invites.loading) {
    return <ListLoading label={t('common.loading')} />;
  }

  const grants = queue.data ?? [];
  const open = (invites.data ?? [])
    .filter((invite) => invite.status === 'pending')
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
  const onboarding = (directory.data ?? []).filter((member) => member.status === 'onboarding');
  const [firstInvite] = open;
  const [onlyOnboarding] = onboarding;
  const reviewOpen = Boolean(review?.cycle && reviewCounts(review.items).left > 0);
  if (
    !casework &&
    ownerless.length === 0 &&
    !reviewOpen &&
    grants.length === 0 &&
    !firstInvite &&
    onboarding.length === 0
  ) {
    return <StaffHomeEmpty />;
  }

  return (
    <ListCard label={t('home.forYou')}>
      {casework}
      {ownerless.length > 0 && <OwnerlessRow groups={ownerless} />}
      {review && reviewOpen && <ReviewRow review={review} />}
      {grants.length > 0 && (
        <CardRow
          leading={<CardRowIcon icon={ClipboardCheck} />}
          title={t('home.grantsToApprove')}
          sub={grantsLine(grants, nameOf, t)}
          aside={<CountBadge count={grants.length} />}
          onClick={() => openStaffConsolePage({ view: 'grants', tab: 'forYou' })}
        />
      )}
      {firstInvite && (
        <CardRow
          leading={<CardRowIcon icon={Link} />}
          title={t('home.invitesOpen')}
          sub={t('home.invitesLine', {
            count: open.length,
            when: formatStaffDeadline(firstInvite.expiresAt, t, locale),
          })}
          onClick={() => openStaffConsolePage({ view: 'invites' })}
        />
      )}
      {onboarding.length > 0 && (
        <CardRow
          leading={<CardRowIcon icon={Hourglass} />}
          title={t('home.onboarding')}
          sub={onboardingLine(onboarding, t, locale)}
          onClick={() =>
            onboarding.length === 1 && onlyOnboarding
              ? openStaffConsolePage({ view: 'person', uid: onlyOnboarding.uid })
              : openStaffConsolePage({ view: 'people', status: 'onboarding' })
          }
        />
      )}
    </ListCard>
  );
}

/** "Grupo sem quem cuida · Compras en e fr · escolher quem cuida" (IN0; D46 regra 6). */
function OwnerlessRow({ groups }: { groups: StaffGroupView[] }) {
  const { t, i18n } = useTranslation();
  const [only] = groups;
  return (
    <CardRow
      leading={<CardRowIcon icon={TriangleAlert} warn />}
      title={
        groups.length === 1 ? t('home.noOwnerOne') : t('home.noOwnerMany', { count: groups.length })
      }
      sub={t('home.noOwnerLine', {
        groups: joinStaffList(
          groups.map((group) => group.name),
          i18n.language
        ),
      })}
      aside={<CountBadge count={groups.length} />}
      onClick={() =>
        groups.length === 1 && only
          ? openStaffConsolePage({ view: 'group', groupId: only.id })
          : openStaffConsolePage({ view: 'groups' })
      }
    />
  );
}

/** O prazo destacado; o `<Trans>` põe o texto dentro. */
function UrgentText({ children }: { children?: ReactNode }) {
  return <StatusText tone="warn">{children}</StatusText>;
}

/**
 * "Revisão de acessos · faltam 5 de 9 · termina em 2 dias" enquanto a revisão está aberta e falta
 * alguém; nos 3 últimos dias, o prazo fica destacado (IN0, D45).
 */
function ReviewRow({ review }: { review: StaffReviewView }) {
  const { t, i18n } = useTranslation();
  if (!review.cycle) return null;
  const { total, left } = reviewCounts(review.items);
  if (left === 0) return null;
  const when = reviewEndsWhen(review.cycle.closesAt, t, i18n.language);
  return (
    <CardRow
      leading={<CardRowIcon icon={ListChecks} />}
      title={t('home.review')}
      sub={
        <Trans
          i18nKey="home.reviewLine"
          count={left}
          values={{ count: left, total, when: when.text }}
          components={{ warn: when.urgent ? <UrgentText /> : <span /> }}
        />
      }
      aside={<CountBadge count={left} />}
      onClick={() => openStaffConsolePage({ view: 'review' })}
    />
  );
}

function TeamTiles({ me }: { me: ConsoleMe }) {
  const { t, i18n } = useTranslation();
  const people = useStaffDirectory(me).data;
  const groups = useStaffGroups(me).data;
  const active = people?.filter((member) => member.status === 'active').length ?? 0;
  const ownerless = groupsWithoutOwner(groups);
  // O ladrilho diz que papéis os grupos dão ("Atendimento 1 e Atendimento 2"), não o nome de cada grupo;
  // com grupo sem quem cuida, diz quantos (D46).
  const names = [...new Set(groups?.map((group) => t(`roleNames.${group.roleId}`)) ?? [])];
  return (
    <div className="grid grid-cols-2 gap-2">
      <StatTile
        label={t('home.people')}
        value={people ? people.length : '…'}
        hint={people ? t('home.peopleActive', { count: active }) : undefined}
      />
      <StatTile
        label={t('home.groups')}
        value={groups ? groups.length : '…'}
        hint={
          ownerless > 0
            ? t('team.groupsNoOwner', { count: ownerless })
            : names.length > 0 && names.length <= GROUP_NAMES_MAX
              ? joinStaffList(names, i18n.language)
              : undefined
        }
      />
    </div>
  );
}
