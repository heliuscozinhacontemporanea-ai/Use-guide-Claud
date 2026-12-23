import { KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ListCard } from '../../../../ui/components/ListRows';
import type { ConsoleMe } from '../../types/staffConsole';
import { formatStaffShortDate } from '../../utils/staffDates';
import { staffScopeText } from '../../utils/staffText';
import { StaffInfoRow } from '../layout/StaffInfoRow';
import { StaffNavRow } from '../layout/StaffNavRow';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { openStaffConsolePage } from '../team/staffConsolePages';

/**
 * EN6 › Meus papéis: cada papel com o grupo e o escopo, e o fim quando o acesso é temporário (D45);
 * tocar mostra o que ele pode (EQ7).
 */
export function StaffAccountRolesPage({ me }: { me: ConsoleMe }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const grants = me.member.grants;
  return (
    <ConsoleScreen>
      <ListCard label={t('account.roles')}>
        {me.member.isOwner && <StaffInfoRow icon={KeyRound} title={t('ownerRole')} />}
        {!me.member.isOwner && grants.length === 0 && (
          <StaffInfoRow icon={KeyRound} title={t('account.rolesNone')} />
        )}
        {grants.map((grant) => {
          const group = me.groups.find((item) => item.id === grant.groupId);
          return (
            <StaffNavRow
              key={grant.grantId}
              icon={KeyRound}
              title={t(`roleNames.${grant.roleId}`)}
              sub={[
                grant.endsAt
                  ? t('home.accessRoleUntil', {
                      group: group?.name ?? t('common.none'),
                      date: formatStaffShortDate(grant.endsAt, locale),
                    })
                  : t('home.accessRole', { group: group?.name ?? t('common.none') }),
                staffScopeText(grant.scope, t, locale),
              ].join(t('common.listSeparator'))}
              pending={grant.trainedAt ? undefined : t('before.missing')}
              onClick={() => openStaffConsolePage({ view: 'role', roleId: grant.roleId })}
            />
          );
        })}
      </ListCard>
    </ConsoleScreen>
  );
}
