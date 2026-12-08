import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { revokeStaffInviteUseCase } from '../../../application/usecases/revokeStaffInviteUseCase';
import { refreshStaffTeam } from '../../../hooks/useStaffTeamData';
import { type ConsoleMe, INVITE_REVOCATION_REASONS } from '../../../types/staffConsole';
import { StaffDecisionIntro, StaffDecisionPage } from '../StaffDecisionPage';
import { staffConsolePages } from '../staffConsolePages';

/** Cancelar convite: o link deixa de valer na hora; motivo da lista fechada. */
export function StaffRevokeInvitePage({ me, inviteId }: { me: ConsoleMe; inviteId: string }) {
  const { t } = useTranslation();
  return (
    <StaffDecisionPage
      reasons={INVITE_REVOCATION_REASONS}
      reasonGroup="inviteRevocation"
      tone="danger"
      submitLabel={t('revokeInvite.submit')}
      intro={
        <StaffDecisionIntro heading={t('revokeInvite.heading')} body={t('revokeInvite.body')} />
      }
      onSubmit={async (decision) => {
        await revokeStaffInviteUseCase(inviteId, decision);
        toast.success(t('revokeInvite.done'));
        await refreshStaffTeam(me, ['invites']);
        staffConsolePages.back();
      }}
    />
  );
}
