import { Plus, UsersRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../../shared/utils/cn';
import { CardRow, CardRowIcon } from '../../../../../ui/components/CardRow';
import { ListCard } from '../../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../../ui/components/ListState';
import { StatusText } from '../../../../../ui/components/StatusText';
import { BUTTON_SECONDARY } from '../../../../../ui/styles/controls';
import { useStaffNames } from '../../../hooks/useStaffNames';
import {
  useStaffDirectory,
  useStaffGroups,
  useStaffPendingGrants,
} from '../../../hooks/useStaffTeamData';
import type { ConsoleMe } from '../../../types/staffConsole';
import { staffManagesAllGroups } from '../../../utils/staffCan';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { staffConsolePages } from '../staffConsolePages';
import { groupMembers, groupsNoOwnerFirst, groupWaiting } from './staffGroupFacts';

/**
 * EQ4: cada grupo tem um papel, um escopo e um dono. O grupo sem quem cuida vem primeiro, com o aviso no
 * lugar do dono (D46). Criar grupo é do Administrador de acesso e do Responsável.
 */
export function StaffGroupsPage({ me }: { me: ConsoleMe }) {
  const { t } = useTranslation();
  const groups = useStaffGroups(me);
  const members = useStaffDirectory(me).data ?? [];
  const pending = useStaffPendingGrants(me).data ?? [];
  const nameOf = useStaffNames(me);
  const separator = t('common.listSeparator');

  const list = () => {
    if (groups.loading) return <ListLoading label={t('common.loading')} />;
    if (groups.error) {
      return (
        <ListError
          message={t(`errors.${groups.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={groups.retry}
        />
      );
    }
    const items = groupsNoOwnerFirst(groups.data ?? []);
    if (items.length === 0) return <ListEmpty message={t('groups.empty')} />;
    return (
      <ListCard label={t('groups.title')}>
        {items.map((group) => {
          const waiting = groupWaiting(group, pending);
          const facts = [
            t('groups.people', { count: groupMembers(group, members).length }),
            ...(waiting > 0 ? [t('groups.waiting', { count: waiting })] : []),
            t(`roleNames.${group.roleId}`),
          ];
          const sub = group.ownerGap ? (
            <>
              {facts.join(separator)}
              {separator}
              <StatusText tone="warn">{t('groups.noOwner')}</StatusText>
            </>
          ) : (
            [...facts, t('groups.owner', { name: nameOf(group.ownerUid) })].join(separator)
          );
          return (
            <CardRow
              key={group.id}
              leading={<CardRowIcon icon={UsersRound} />}
              title={group.name}
              sub={sub}
              onClick={() => staffConsolePages.push({ view: 'group', groupId: group.id })}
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
        staffManagesAllGroups(me) && (
          <button
            type="button"
            onClick={() => staffConsolePages.push({ view: 'groupForm' })}
            className={cn(
              BUTTON_SECONDARY,
              'w-full min-h-[52px] text-base inline-flex items-center justify-center gap-2'
            )}
          >
            <Plus size={18} aria-hidden="true" />
            {t('groups.create')}
          </button>
        )
      }
    >
      {list()}
    </ConsoleScreen>
  );
}
