import { ClipboardCheck, KeyRound, Link, User, UsersRound } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { StatTile } from '../../../../ui/components/StatTile';
import { useStaffRoles } from '../../hooks/useStaffRoles';
import {
  useStaffDecisionQueue,
  useStaffDirectory,
  useStaffGroups,
  useStaffOpenInvites,
} from '../../hooks/useStaffTeamData';
import type { ConsoleMe } from '../../types/staffConsole';
import { staffCan } from '../../utils/staffCan';
import { StaffCountBadge } from './StaffCountBadge';
import { staffConsolePages } from './staffConsolePages';
import { prefetchStaffConsolePages } from './useStaffConsoleStack';

/** EQ1: pessoas, grupos, papéis, concessões e convites (organizações e revisão na fase 6). */
export function StaffTeamRoot({ me }: { me: ConsoleMe }) {
  const { t } = useTranslation();
  const people = useStaffDirectory(me).data;
  const groups = useStaffGroups(me).data;
  const queue = useStaffDecisionQueue(me).data;
  const invites = useStaffOpenInvites(me).data;
  const roles = useStaffRoles().data;
  const active = people?.filter((member) => member.status === 'active').length ?? 0;
  const onboarding = people?.filter((member) => member.status === 'onboarding').length ?? 0;
  const open = invites?.filter((invite) => invite.status === 'pending').length ?? 0;
  const forYou = queue?.length ?? 0;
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
        <StatTile label={t('team.groups')} value={groups ? groups.length : loading} />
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
            sub={groups ? String(groups.length) : undefined}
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
            aside={<StaffCountBadge count={forYou} />}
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
        </ListCard>
      </div>
    </>
  );
}
