import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { revokeStaffGrantUseCase } from '../../../application/usecases/revokeStaffGrantUseCase';
import { useStaffHandover } from '../../../hooks/useStaffHandover';
import { refreshStaffTeam } from '../../../hooks/useStaffTeamData';
import {
  type ConsoleMe,
  GRANT_REVOCATION_REASONS,
  type StaffRoleId,
} from '../../../types/staffConsole';
import { StaffDecisionIntro, StaffDecisionPage } from '../StaffDecisionPage';
import { staffConsolePages } from '../staffConsolePages';
import { StaffHandoverSection } from './StaffHandoverSection';

/**
 * EQ3c: encerrar um papel vale na hora; os outros papéis da pessoa continuam. Quando era o papel que
 * deixava a pessoa cuidar de grupos, pede quem passa a cuidar de cada um (D46).
 */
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
  const handover = useStaffHandover({ grantId });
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
      section={<StaffHandoverSection me={me} handover={handover} name={name} mode="revoke" />}
      beforeSubmit={handover.check}
      blocked={handover.blocked}
      onSubmit={(decision) =>
        handover.run(async (newOwners) => {
          await revokeStaffGrantUseCase(grantId, { ...decision, newOwners });
          toast.success(t('endRole.done'));
          await refreshStaffTeam(me, ['directory', 'grants', 'groups']);
          staffConsolePages.back();
        })
      }
    />
  );
}
