import { ClipboardCheck, KeyRound, Link, ListChecks, User, UsersRound } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { Translate } from '../../../../shared/i18n/translate';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { StatTile } from '../../../../ui/components/StatTile';
import { StatusText } from '../../../../ui/components/StatusText';
import { useStaffRoles } from '../../hooks/useStaffRoles';
import {
  staffReviewPending,
  useStaffDecisionQueue,
  useStaffDirectory,
  useStaffGroups,
  useStaffOpenInvites,
  useStaffReview,
} from '../../hooks/useStaffTeamData';
import type { ConsoleMe, StaffReviewView } from '../../types/staffConsole';
import { staffCan } from '../../utils/staffCan';
import { formatReviewMonthShort, reviewCounts, reviewEndsWhen } from '../../utils/staffReviewText';
import { groupsWithoutOwner } from './groups/staffGroupFacts';
import { CountBadge } from '../../../../ui/console/CountBadge';
import { staffConsolePages } from './staffConsolePages';
import { prefetchStaffConsolePages } from './useStaffConsoleStack';

/** "março · faltam 5 de 9 · termina em 2 dias", ou "abre em 1º de junho" fora da revisão (EQ1). */
function reviewLine(view: StaffReviewView, t: Translate, locale: string): string {
  if (!view.cycle) {
    return t('team.reviewNext', { month: formatReviewMonthShort(view.nextOpensAt, locale) });
  }
  const month = formatReviewMonthShort(view.cycle.opensAt, locale);
  const { total, left } = reviewCounts(view.items);
  if (left === 0) return t('team.reviewDone', { month });
  return t('team.reviewOpen', {
    month,
    count: left,
    total,
    when: reviewEndsWhen(view.cycle.closesAt, t, locale).text,
  });
}

/**
 * EQ1: pessoas, grupos (com os que estão sem quem cuida, D46), papéis, concessões, convites e a revisão de
 * acessos (organizações na fase 6).
 */
export function StaffTeamRoot({ me }: { me: ConsoleMe }) {
  const { t, i18n } = useTranslation();
  const people = useStaffDirectory(me).data;
  const review = useStaffReview(me).data;
  const reviewLeft = staffReviewPending(review).length;
  const groups = useStaffGroups(me).data;
  const queue = useStaffDecisionQueue(me).data;
  const invites = useStaffOpenInvites(me).data;
  const roles = useStaffRoles().data;
  const active = people?.filter((member) => member.status === 'active').length ?? 0;
  const onboarding = people?.filter((member) => member.status === 'onboarding').length ?? 0;
  const open = invites?.filter((invite) => invite.status === 'pending').length ?? 0;
  const forYou = queue?.length ?? 0;
  const ownerless = groupsWithoutOwner(groups);
  const canSeeInvites = staffCan(me, 'staff.invite', 'group.manage');
  const loading = '…';

  // Daqui, toda linha abre uma página da pilha: o código dela já vem (DESIGN.md P12).
  useEffect(prefetchStaffConsolePages, []);

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <StatTile
          label={t('team.people')}
          value={people ? active + onboarding : loading}
          hint={people ? t('team.statsPeopleLine', { count: active, onboarding }) : undefined}
        />
        <StatTile
          label={t('team.groups')}
          value={groups ? groups.length : loading}
          hint={ownerless > 0 ? t('team.groupsNoOwner', { count: ownerless }) : undefined}
        />
      </div>
      <div className="mt-4">
        <ListCard label={t('tools.equipe.name')}>
          <CardRow
            leading={<CardRowIcon icon={User} />}
            title={t('team.people')}
            sub={people ? String(active + onboarding) : undefined}
            onClick={() => staffConsolePages.push({ view: 'people' })}
          />
          <CardRow
            leading={<CardRowIcon icon={UsersRound} />}
            title={t('team.groups')}
            sub={
              groups ? (
                ownerless > 0 ? (
                  <>
                    {groups.length}
                    {t('common.listSeparator')}
                    <StatusText tone="warn">
                      {t('team.groupsNoOwner', { count: ownerless })}
                    </StatusText>
                  </>
                ) : (
                  String(groups.length)
                )
              ) : undefined
            }
            onClick={() => staffConsolePages.push({ view: 'groups' })}
          />
          <CardRow
            leading={<CardRowIcon icon={KeyRound} />}
            title={t('team.roles')}
            sub={roles ? t('team.rolesLine', { count: roles.length }) : undefined}
            onClick={() => staffConsolePages.push({ view: 'roles' })}
          />
          <CardRow
            leading={<CardRowIcon icon={ClipboardCheck} />}
            title={t('team.grants')}
            sub={
              staffCan(me, 'grant.approve') && queue
                ? forYou > 0
                  ? t('team.grantsForYou', { count: forYou })
                  : t('team.grantsNone')
                : undefined
            }
            aside={<CountBadge count={forYou} />}
            onClick={() => staffConsolePages.push({ view: 'grants' })}
          />
          {canSeeInvites && (
            <CardRow
              leading={<CardRowIcon icon={Link} />}
              title={t('team.invites')}
              sub={
                invites
                  ? open > 0
                    ? t('team.invitesOpen', { count: open })
                    : t('team.invitesNone')
                  : undefined
              }
              onClick={() => staffConsolePages.push({ view: 'invites' })}
            />
          )}
          {staffCan(me, 'group.manage') && (
            <CardRow
              leading={<CardRowIcon icon={ListChecks} />}
              title={t('team.review')}
              sub={review ? reviewLine(review, t, i18n.language) : undefined}
              aside={<CountBadge count={reviewLeft} />}
              onClick={() => staffConsolePages.push({ view: 'review' })}
            />
          )}
        </ListCard>
      </div>
    </>
  );
}
