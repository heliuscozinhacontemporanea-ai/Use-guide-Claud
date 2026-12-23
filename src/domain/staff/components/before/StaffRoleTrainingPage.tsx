import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { ListError } from '../../../../ui/components/ListState';
import { Skeleton } from '../../../../ui/components/Skeleton';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { completeStaffOnboardingStepUseCase } from '../../application/usecases/completeStaffOnboardingStepUseCase';
import { useStaffSession } from '../../context/StaffSessionContext';
import { useStaffRoles } from '../../hooks/useStaffRoles';
import type { ConsoleMe, StaffRoleId, StaffRoleView } from '../../types/staffConsole';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="mt-5 first:mt-0">
      <h3 className="text-title font-semibold text-ink">{title}</h3>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-body text-ink-muted marker:text-ink-subtle">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

/** O que o papel faz, para quem passa adiante e como chega à pessoa, tudo a partir da definição do papel. */
function RoleTrainingContent({ role }: { role: StaffRoleView }) {
  const { t } = useTranslation();
  // As chaves das permissões têm ponto ("case.read"): o objeto inteiro evita o separador do i18next.
  const permissionTexts = t('permissions', { returnObjects: true }) as Record<string, string>;
  const commonItems = t('training.commonItems', { returnObjects: true }) as string[];
  const forwards = role.forwardsTo.map((target) =>
    target === 'owner' ? t('ownerRole') : t(`roleNames.${target}`)
  );
  const values = {
    proposer: t(`proposers.${role.proposer}`),
    approver: role.approver ? t(`approvers.${role.approver}`) : '',
  };
  return (
    <>
      <Section
        title={t('training.does')}
        items={role.permissions.map((permission) => permissionTexts[permission] ?? permission)}
      />
      <Section
        title={t('training.forwards')}
        items={forwards.length > 0 ? forwards : [t('training.forwardsNone')]}
      />
      <Section
        title={t('training.how')}
        items={[t(role.approver ? 'training.howApproval' : 'training.howDirect', values)]}
      />
      <Section title={t('training.common')} items={commonItems} />
    </>
  );
}

/** Treinamento de um papel (EN4): concluir libera o papel por 12 meses. */
export function StaffRoleTrainingPage({
  me,
  roleId,
  onDone,
}: {
  me: ConsoleMe;
  roleId: StaffRoleId;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { reloadMe } = useStaffSession();
  const roles = useStaffRoles();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const role = roles.data?.find((item) => item.id === roleId) ?? null;

  const finish = async () => {
    setSending(true);
    setError(null);
    try {
      await completeStaffOnboardingStepUseCase({
        step: 'roleTraining',
        version: me.onboardingVersions.roleTraining,
        roleId,
      });
      await reloadMe();
      onDone();
    } catch (failure) {
      setError(stableErrorCode(failure));
    } finally {
      setSending(false);
    }
  };

  return (
    <ConsoleScreen
      footer={
        role ? (
          <button
            type="button"
            onClick={() => void finish()}
            disabled={sending}
            className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
          >
            {t('training.finish')}
          </button>
        ) : undefined
      }
    >
      {roles.loading && (
        <div aria-busy="true" className="space-y-3">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-12 w-full" />
          <span className="sr-only">{t('common.loading')}</span>
        </div>
      )}
      {roles.error && (
        <ListError
          message={t(`errors.${roles.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={roles.retry}
        />
      )}
      {roles.data && !role && <ConsoleFormError code="NOT_FOUND" />}
      {role && <RoleTrainingContent role={role} />}
      <ConsoleFormError code={error} />
    </ConsoleScreen>
  );
}
