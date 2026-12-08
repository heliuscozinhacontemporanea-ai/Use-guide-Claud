// Fachada do domínio da equipe no frontend (AGENTS.md §5.2): o console (`src/console`) monta estas
// telas; nenhum outro domínio as importa.
export { StaffBeforeStartScreen } from './components/before/StaffBeforeStartScreen';
export { StaffFirstAccessScreen } from './components/firstAccess/StaffFirstAccessScreen';
export { StaffAcceptInviteScreen } from './components/invite/StaffAcceptInviteScreen';
export { StaffSignInScreen } from './components/signIn/StaffSignInScreen';
export {
  StaffSessionProvider,
  type StaffSessionState,
  useStaffSession,
} from './context/StaffSessionContext';
export type { ConsoleMe } from './types/staffConsole';
export type { StaffAccount } from './types/staffSession';
