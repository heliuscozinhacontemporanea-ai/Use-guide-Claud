// Fachada do domínio da equipe no frontend (AGENTS.md §5.2): o console (`src/console`) monta estas
// telas; nenhum outro domínio as importa.
export { StaffAccountActionScreen } from './components/action/StaffAccountActionScreen';
export { StaffBeforeStartScreen } from './components/before/StaffBeforeStartScreen';
export { StaffFirstAccessScreen } from './components/firstAccess/StaffFirstAccessScreen';
export { StaffHomeContent } from './components/home/StaffHomeContent';
export { StaffNoAccessContent } from './components/home/StaffNoAccessContent';
export { StaffAcceptInviteScreen } from './components/invite/StaffAcceptInviteScreen';
export { StaffSignInScreen } from './components/signIn/StaffSignInScreen';
export { StaffStepUpSheet, type StaffStepUpSheetProps } from './components/stepUp/StaffStepUpSheet';
export { StaffTeamRoot } from './components/team/StaffTeamRoot';
export {
  openStaffConsolePage,
  type StaffConsoleStackActions,
} from './components/team/staffConsolePages';
export {
  prefetchStaffConsolePages,
  useStaffConsoleStack,
} from './components/team/useStaffConsoleStack';
export {
  StaffSessionProvider,
  type StaffSessionState,
  useStaffSession,
} from './context/StaffSessionContext';
export { useStaffTeamBadge } from './hooks/useStaffTeamData';
export { type ConsoleMe, STAFF_INVITE_PATH } from './types/staffConsole';
export type { StaffAccount, StaffSignInIntent } from './types/staffSession';
