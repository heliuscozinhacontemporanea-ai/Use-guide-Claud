import type { ConsoleMe } from '../../types/staffConsole';
import { StaffAccountPage } from '../account/StaffAccountPage';
import { StaffAccountPreferencesPage } from '../account/StaffAccountPreferencesPage';
import { StaffAccountRolesPage } from '../account/StaffAccountRolesPage';
import { StaffAccountTrainingsPage } from '../account/StaffAccountTrainingsPage';
import { StaffAccountsPage } from '../before/StaffAccountsPage';
import { StaffEndRolePage } from './access/StaffEndRolePage';
import { StaffOffboardPage } from './access/StaffOffboardPage';
import { StaffProposePage } from './access/StaffProposePage';
import { StaffDecidePage } from './grants/StaffDecidePage';
import { StaffGrantsPage } from './grants/StaffGrantsPage';
import { StaffGroupFormPage } from './groups/StaffGroupFormPage';
import { StaffGroupPage } from './groups/StaffGroupPage';
import { StaffGroupsPage } from './groups/StaffGroupsPage';
import { StaffInviteCreatedPage } from './invites/StaffInviteCreatedPage';
import { StaffInviteFormPage } from './invites/StaffInviteFormPage';
import { StaffInvitesPage } from './invites/StaffInvitesPage';
import { StaffRevokeInvitePage } from './invites/StaffRevokeInvitePage';
import { StaffPeoplePage } from './people/StaffPeoplePage';
import { StaffPersonPage } from './people/StaffPersonPage';
import { StaffReviewPage } from './review/StaffReviewPage';
import { StaffReviewRemovePage } from './review/StaffReviewRemovePage';
import { StaffRolePage } from './roles/StaffRolePage';
import { StaffRolesPage } from './roles/StaffRolesPage';
import {
  type StaffConsolePage,
  type StaffConsoleStackActions,
  staffConsolePages,
} from './staffConsolePages';

/** Uma página da pilha do console, baixada na primeira abertura (DESIGN.md P11). */
export function StaffConsolePageView({
  page,
  me,
  actions,
}: {
  page: StaffConsolePage;
  me: ConsoleMe;
  actions: StaffConsoleStackActions;
}) {
  switch (page.view) {
    case 'people':
      return <StaffPeoplePage me={me} initialStatus={page.status} />;
    case 'person':
      return <StaffPersonPage me={me} uid={page.uid} />;
    case 'offboard':
      return <StaffOffboardPage me={me} uid={page.uid} name={page.name} />;
    case 'endRole':
      return (
        <StaffEndRolePage
          me={me}
          grantId={page.grantId}
          roleId={page.roleId}
          name={page.name}
          group={page.group}
        />
      );
    case 'propose':
      return <StaffProposePage me={me} uid={page.uid} name={page.name} />;
    case 'groups':
      return <StaffGroupsPage me={me} />;
    case 'group':
      return <StaffGroupPage me={me} groupId={page.groupId} />;
    case 'groupForm':
      return <StaffGroupFormPage me={me} groupId={page.groupId} />;
    case 'roles':
      return <StaffRolesPage />;
    case 'role':
      return <StaffRolePage roleId={page.roleId} />;
    case 'grants':
      return <StaffGrantsPage me={me} initialTab={page.tab} />;
    case 'decide':
      return <StaffDecidePage me={me} grantId={page.grantId} />;
    case 'invites':
      return <StaffInvitesPage me={me} initialTab={page.tab} />;
    case 'invite':
      return <StaffInviteFormPage me={me} groupId={page.groupId} />;
    case 'inviteCreated':
      return (
        <StaffInviteCreatedPage email={page.email} expiresAt={page.expiresAt} link={page.link} />
      );
    case 'revokeInvite':
      return <StaffRevokeInvitePage me={me} inviteId={page.inviteId} />;
    case 'review':
      return <StaffReviewPage me={me} />;
    case 'reviewRemove':
      return (
        <StaffReviewRemovePage
          me={me}
          grantId={page.grantId}
          roleId={page.roleId}
          name={page.name}
          group={page.group}
        />
      );
    case 'account':
      return <StaffAccountPage me={me} />;
    case 'accountRoles':
      return <StaffAccountRolesPage me={me} />;
    case 'accountTrainings':
      return <StaffAccountTrainingsPage me={me} onOpenBefore={actions.openBefore} />;
    case 'accountDeclarations':
      return <StaffAccountsPage me={me} onDone={() => staffConsolePages.back()} />;
    case 'accountPreferences':
      return <StaffAccountPreferencesPage />;
  }
}
