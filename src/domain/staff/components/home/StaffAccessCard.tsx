import { FileText, KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import type { ConsoleMe } from '../../types/staffConsole';
import {
  formatStaffMonth,
  formatStaffShortDate,
  staffTrainingsValidUntil,
} from '../../utils/staffDates';

/**
 * "Seu acesso" (IN0b, EN6): cada papel com o grupo, o fim só no acesso temporário (D45), e até quando
 * os treinamentos valem.
 */
export function StaffAccessCard({ me, onOpen }: { me: ConsoleMe; onOpen?: () => void }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const until = staffTrainingsValidUntil(me);
  const groupName = (id: string) =>
    me.groups.find((group) => group.id === id)?.name ?? t('common.none');
  return (
    <ListCard label={t('home.access')}>
      {me.member.isOwner && (
        <CardRow leading={<CardRowIcon icon={KeyRound} />} title={t('ownerRole')} />
      )}
      {!me.member.isOwner && me.member.grants.length === 0 && (
        <CardRow leading={<CardRowIcon icon={KeyRound} />} title={t('account.rolesNone')} />
      )}
      {me.member.grants.map((grant) => (
        <CardRow
          key={grant.grantId}
          leading={<CardRowIcon icon={KeyRound} />}
          title={t(`roleNames.${grant.roleId}`)}
          sub={
            grant.endsAt
              ? t('home.accessRoleUntil', {
                  group: groupName(grant.groupId),
                  date: formatStaffShortDate(grant.endsAt, locale),
                })
              : t('home.accessRole', { group: groupName(grant.groupId) })
          }
          onClick={onOpen}
        />
      ))}
      <CardRow
        leading={<CardRowIcon icon={FileText} />}
        title={t('account.trainings')}
        sub={
          until
            ? t('home.trainingsLine', { date: formatStaffMonth(until, locale) })
            : t('account.trainingsMissing')
        }
        onClick={onOpen}
      />
    </ListCard>
  );
}
