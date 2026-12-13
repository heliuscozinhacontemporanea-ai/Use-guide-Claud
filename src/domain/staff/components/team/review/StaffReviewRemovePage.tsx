import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { revokeStaffGrantUseCase } from '../../../application/usecases/revokeStaffGrantUseCase';
import { refreshStaffTeam } from '../../../hooks/useStaffTeamData';
import {
  type ConsoleMe,
  GRANT_REVOCATION_REASONS,
  type StaffRoleId,
} from '../../../types/staffConsole';
import { StaffDecisionIntro, StaffDecisionPage } from '../StaffDecisionPage';
import { staffConsolePages } from '../staffConsolePages';

/**
 * EQ11b: tirar na revisão é encerrar o papel, com os motivos de "Encerrar papel"; vale na hora e fica na
 * Auditoria. Página cheia porque tem a nota (DESIGN.md §8).
 */
export function StaffReviewRemovePage({
  me,
  grantId,
  roleId,
  name,
  group,
}: {
  me: ConsoleMe;
  grantId: string;
  roleId: StaffRoleId;
  name: string;
  group: string;
}) {
  const { t } = useTranslation();
  const role = t(`roleNames.${roleId}`);
  return (
    <StaffDecisionPage
      reasons={GRANT_REVOCATION_REASONS}
      reasonGroup="revocation"
      tone="danger"
      submitLabel={t('reviewRemove.submit')}
      intro={
        <StaffDecisionIntro
          heading={t('reviewRemove.heading', { role, name })}
          body={t('reviewRemove.body', { name, group })}
        />
      }
      onSubmit={async (decision) => {
        await revokeStaffGrantUseCase(grantId, decision);
        toast.success(t('reviewRemove.done'));
        await refreshStaffTeam(me, ['review', 'directory', 'grants']);
        staffConsolePages.back();
      }}
    />
  );
}
