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

/** EQ3c: encerrar um papel vale na hora; os outros papéis da pessoa continuam. */
export function StaffEndRolePage({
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
      submitLabel={t('endRole.submit')}
      intro={
        <StaffDecisionIntro
          heading={t('endRole.heading', { role })}
          body={t('endRole.body', { name, group })}
        />
      }
      onSubmit={async (decision) => {
        await revokeStaffGrantUseCase(grantId, decision);
        toast.success(t('endRole.done'));
        await refreshStaffTeam(me, ['directory', 'grants']);
        staffConsolePages.back();
      }}
    />
  );
}
