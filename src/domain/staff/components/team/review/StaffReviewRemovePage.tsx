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
import { StaffHandoverSection } from '../access/StaffHandoverSection';
import { StaffDecisionIntro, StaffDecisionPage } from '../StaffDecisionPage';
import { staffConsolePages } from '../staffConsolePages';

/**
 * EQ11b: tirar na revisão é encerrar o papel, com os motivos de "Encerrar papel"; vale na hora e fica na
 * Auditoria, com a marca da revisão. Pede quem passa a cuidar dos grupos como o EQ3c (D46). Página cheia
 * porque tem a nota (DESIGN.md §8).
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
  const handover = useStaffHandover({ grantId });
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
      section={<StaffHandoverSection me={me} handover={handover} name={name} mode="revoke" />}
      beforeSubmit={handover.check}
      blocked={handover.blocked}
      onSubmit={(decision) =>
        handover.run(async (newOwners) => {
          await revokeStaffGrantUseCase(grantId, { ...decision, newOwners, inReview: true });
          toast.success(t('reviewRemove.done'));
          await refreshStaffTeam(me, ['review', 'directory', 'grants', 'groups']);
          staffConsolePages.back();
        })
      }
    />
  );
}
