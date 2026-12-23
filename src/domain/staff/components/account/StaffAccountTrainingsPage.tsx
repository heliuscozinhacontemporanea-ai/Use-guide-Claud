import { CircleCheck, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ListCard } from '../../../../ui/components/ListRows';
import {
  type ConsoleMe,
  STAFF_TRAINING_VALIDITY_DAYS,
  type StaffRoleId,
} from '../../types/staffConsole';
import { formatStaffDate } from '../../utils/staffDates';
import { StaffInfoRow } from '../layout/StaffInfoRow';
import { StaffNavRow } from '../layout/StaffNavRow';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';

const DAY_MS = 86_400_000;

function validUntil(at: string): string {
  return new Date(Date.parse(at) + STAFF_TRAINING_VALIDITY_DAYS * DAY_MS).toISOString();
}

/**
 * EN6 › Termo e treinamentos: a versão do termo aceito e até quando a LGPD e cada treinamento valem.
 * O que falta (ou venceu) leva ao Antes de começar, que é onde se faz.
 */
export function StaffAccountTrainingsPage({
  me,
  onOpenBefore,
}: {
  me: ConsoleMe;
  onOpenBefore: () => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const { onboarding } = me.member;
  const done = me.onboardingDone;
  const roleIds = [...new Set(me.member.grants.map((grant) => grant.roleId))];

  const missingRow = (key: string, title: string) => (
    <StaffNavRow
      key={key}
      icon={FileText}
      title={title}
      pending={t('before.missing')}
      onClick={onOpenBefore}
    />
  );

  const trainingRow = (roleId: StaffRoleId) => {
    const title = t('account.trainingRow', { role: t(`roleNames.${roleId}`) });
    const at = onboarding.roleTrainings[roleId]?.at;
    if (!done.roleTrainings[roleId] || !at) return missingRow(roleId, title);
    return (
      <StaffInfoRow
        key={roleId}
        icon={CircleCheck}
        done
        title={title}
        sub={t('account.until', { date: formatStaffDate(validUntil(at), locale) })}
      />
    );
  };

  return (
    <ConsoleScreen>
      <ListCard label={t('account.trainings')}>
        {done.confidentiality && onboarding.confidentialityAcceptedAt ? (
          <StaffInfoRow
            icon={CircleCheck}
            done
            title={t('account.termsRow')}
            sub={t('account.versionOn', {
              version: onboarding.confidentialityVersion ?? me.onboardingVersions.confidentiality,
              date: formatStaffDate(onboarding.confidentialityAcceptedAt, locale),
            })}
          />
        ) : (
          missingRow('terms', t('account.termsRow'))
        )}
        {done.lgpdTraining && onboarding.lgpdTrainingAt ? (
          <StaffInfoRow
            icon={CircleCheck}
            done
            title={t('account.lgpdRow')}
            sub={t('account.until', {
              date: formatStaffDate(validUntil(onboarding.lgpdTrainingAt), locale),
            })}
          />
        ) : (
          missingRow('lgpd', t('account.lgpdRow'))
        )}
        {roleIds.map(trainingRow)}
      </ListCard>
    </ConsoleScreen>
  );
}
