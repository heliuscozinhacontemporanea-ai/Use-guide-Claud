import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { offboardStaffMemberUseCase } from '../../../application/usecases/offboardStaffMemberUseCase';
import { useStaffHandover } from '../../../hooks/useStaffHandover';
import { refreshStaffTeam } from '../../../hooks/useStaffTeamData';
import { type ConsoleMe, OFFBOARDING_REASONS } from '../../../types/staffConsole';
import { StaffDecisionIntro, StaffDecisionPage } from '../StaffDecisionPage';
import { staffConsolePages } from '../staffConsolePages';
import { StaffHandoverSection } from './StaffHandoverSection';

/**
 * EQ3b: desligar vale na hora (sai de todos os aparelhos, perde os papéis, a conta é apagada); cada grupo
 * da pessoa passa para quem foi escolhido, na mesma escrita (D46). Volta à lista de pessoas, porque a
 * ficha não existe mais.
 */
export function StaffOffboardPage({ me, uid, name }: { me: ConsoleMe; uid: string; name: string }) {
  const { t } = useTranslation();
  const handover = useStaffHandover({ uid });
  return (
    <StaffDecisionPage
      reasons={OFFBOARDING_REASONS}
      reasonGroup="offboarding"
      tone="danger"
      submitLabel={t('offboard.submit')}
      intro={
        <StaffDecisionIntro heading={t('offboard.heading', { name })} body={t('offboard.body')} />
      }
      section={<StaffHandoverSection me={me} handover={handover} name={name} mode="offboard" />}
      beforeSubmit={handover.check}
      blocked={handover.blocked}
      onSubmit={(decision) =>
        handover.run(async (newOwners) => {
          await offboardStaffMemberUseCase(uid, { ...decision, newOwners });
          toast.success(t('offboard.done', { name }));
          await refreshStaffTeam(me, ['directory', 'grants', 'groups']);
          staffConsolePages.back(2);
        })
      }
    />
  );
}
