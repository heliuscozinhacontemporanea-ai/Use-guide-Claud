import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { offboardStaffMemberUseCase } from '../../../application/usecases/offboardStaffMemberUseCase';
import { refreshStaffTeam } from '../../../hooks/useStaffTeamData';
import { type ConsoleMe, OFFBOARDING_REASONS } from '../../../types/staffConsole';
import { StaffDecisionIntro, StaffDecisionPage } from '../StaffDecisionPage';
import { staffConsolePages } from '../staffConsolePages';

/**
 * EQ3b: desligar vale na hora (sai de todos os aparelhos, perde os papéis, a conta é apagada); volta à
 * lista de pessoas, porque a ficha não existe mais.
 */
export function StaffOffboardPage({ me, uid, name }: { me: ConsoleMe; uid: string; name: string }) {
  const { t } = useTranslation();
  return (
    <StaffDecisionPage
      reasons={OFFBOARDING_REASONS}
      reasonGroup="offboarding"
      tone="danger"
      submitLabel={t('offboard.submit')}
      intro={
        <StaffDecisionIntro heading={t('offboard.heading', { name })} body={t('offboard.body')} />
      }
      onSubmit={async (decision) => {
        await offboardStaffMemberUseCase(uid, decision);
        toast.success(t('offboard.done', { name }));
        await refreshStaffTeam(me, ['directory', 'grants', 'groups']);
        staffConsolePages.back(2);
      }}
    />
  );
}
