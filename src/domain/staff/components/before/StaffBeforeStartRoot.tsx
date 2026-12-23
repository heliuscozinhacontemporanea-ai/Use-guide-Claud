import {
  CircleCheck,
  CircleExclamationPoint,
  FileText,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { ListCard } from '../../../../ui/components/ListRows';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import type { ConsoleMe, StaffRoleId } from '../../types/staffConsole';
import { formatConsoleWhen } from '../../../../shared/utils/consoleTime';
import { StaffInfoRow } from '../layout/StaffInfoRow';
import { StaffNavRow } from '../layout/StaffNavRow';
import { ConsoleNote } from '../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import type { StaffBeforePage } from './staffBeforePages';

/** "Seu papel: Atendimento 1 · Grupo Compras pt-BR"; o Responsável não tem grupo. */
function RoleLine({ me }: { me: ConsoleMe }) {
  const { t } = useTranslation();
  const strong = { b: <strong className="font-semibold text-ink" /> };
  if (me.member.isOwner) {
    return (
      <Trans i18nKey="before.roleOnly" values={{ role: t('ownerRole') }} components={strong} />
    );
  }
  if (me.member.grants.length === 0) return <>{t('before.noRole')}</>;
  const separator = t('common.listSeparator');
  const roles = [...new Set(me.member.grants.map((grant) => t(`roleNames.${grant.roleId}`)))];
  const groups = me.member.grants.map(
    (grant) => me.groups.find((group) => group.id === grant.groupId)?.name ?? t('common.none')
  );
  return (
    <Trans
      i18nKey="before.roleLine"
      values={{ role: roles.join(separator), group: [...new Set(groups)].join(separator) }}
      components={strong}
    />
  );
}

/** EN4: o que falta para o console abrir e para cada papel valer. */
export function StaffBeforeStartRoot({
  me,
  onOpen,
  onOpenConsole,
}: {
  me: ConsoleMe;
  onOpen: (page: StaffBeforePage) => void;
  onOpenConsole: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { onboarding } = me.member;
  const done = me.onboardingDone;
  const when = (iso: string | null) => (iso ? formatConsoleWhen(iso, t, i18n.language) : '');
  const roleIds = [...new Set(me.member.grants.map((grant) => grant.roleId))];

  // Continuar leva ao primeiro passo que falta; com o termo, a LGPD e as contas feitos, abre o console.
  const nextStep = (): StaffBeforePage | null => {
    if (!done.confidentiality) return { view: 'terms' };
    if (!done.lgpdTraining) return { view: 'lgpd' };
    if (!done.declarations) return { view: 'accounts' };
    return null;
  };
  const proceed = () => {
    const next = nextStep();
    if (next) onOpen(next);
    else onOpenConsole();
  };

  const trainingRow = (roleId: StaffRoleId) => {
    const title = t('before.training', { role: t(`roleNames.${roleId}`) });
    if (done.roleTrainings[roleId]) {
      return (
        <StaffInfoRow
          key={roleId}
          icon={CircleCheck}
          done
          title={title}
          sub={t('before.trainingDone', {
            when: when(onboarding.roleTrainings[roleId]?.at ?? null),
          })}
        />
      );
    }
    return (
      <StaffNavRow
        key={roleId}
        icon={FileText}
        title={title}
        sub={t('before.trainingHint')}
        pending={t('before.missing')}
        onClick={() => onOpen({ view: 'training', roleId })}
      />
    );
  };

  return (
    <ConsoleScreen
      footer={
        <button
          type="button"
          onClick={proceed}
          className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
        >
          {t('common.continue')}
        </button>
      }
    >
      <p className="mb-3 text-meta text-ink-muted break-words">
        <RoleLine me={me} />
      </p>
      <ListCard>
        {done.confidentiality ? (
          <StaffInfoRow
            icon={CircleCheck}
            done
            title={t('before.confidentiality')}
            sub={t('before.confidentialityDone', {
              when: when(onboarding.confidentialityAcceptedAt),
            })}
          />
        ) : (
          <StaffNavRow
            icon={FileText}
            title={t('before.confidentiality')}
            pending={t('before.missing')}
            onClick={() => onOpen({ view: 'terms' })}
          />
        )}
        {done.lgpdTraining ? (
          <StaffInfoRow
            icon={CircleCheck}
            done
            title={t('before.lgpd')}
            sub={t('before.lgpdDone', { when: when(onboarding.lgpdTrainingAt) })}
          />
        ) : (
          <StaffNavRow
            icon={ShieldCheck}
            title={t('before.lgpd')}
            pending={t('before.missing')}
            onClick={() => onOpen({ view: 'lgpd' })}
          />
        )}
        {done.declarations ? (
          <StaffInfoRow
            icon={CircleCheck}
            done
            title={t('before.accounts')}
            sub={t('before.accountsDone', { when: when(onboarding.declarationsAt) })}
          />
        ) : (
          <StaffNavRow
            icon={UserCheck}
            title={t('before.accounts')}
            sub={t('before.accountsHint')}
            pending={t('before.missing')}
            onClick={() => onOpen({ view: 'accounts' })}
          />
        )}
        {roleIds.map(trainingRow)}
      </ListCard>
      <div className="mt-3">
        <ConsoleNote icon={CircleExclamationPoint}>{t('before.note')}</ConsoleNote>
      </div>
    </ConsoleScreen>
  );
}
