import { KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ListCard } from '../../../../ui/components/ListRows';
import type { ConsoleMe } from '../../types/staffConsole';
import { formatStaffDate } from '../../utils/staffDates';
import { staffScopeText } from '../../utils/staffText';
import { StaffInfoRow } from '../layout/StaffInfoRow';
import { StaffNavRow } from '../layout/StaffNavRow';
import { StaffPage } from '../layout/StaffPage';
import { openStaffConsolePage } from '../team/staffConsolePages';

/** EN6 › Meus papéis: cada papel com o grupo, o escopo e a validade; tocar mostra o que ele pode (EQ7). */
export function StaffAccountRolesPage({ me }: { me: ConsoleMe }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const grants = [...me.member.grants].sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
  return (
    <StaffPage>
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
                t('home.accessRole', {
                  group: group?.name ?? t('common.none'),
                  date: formatStaffDate(grant.expiresAt, locale),
                }),
                staffScopeText(grant.scope, t, locale),
              ].join(t('common.listSeparator'))}
              pending={grant.trainedAt ? undefined : t('before.missing')}
              onClick={() => openStaffConsolePage({ view: 'role', roleId: grant.roleId })}
            />
          );
        })}
      </ListCard>
    </StaffPage>
  );
}
