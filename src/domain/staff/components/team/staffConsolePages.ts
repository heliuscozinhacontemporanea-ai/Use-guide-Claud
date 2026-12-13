import { createPageStack } from '../../../../ui/hooks/pageStack';
import type { StaffMemberStatus, StaffRoleId } from '../../types/staffConsole';

export type StaffGrantsTab = 'forYou' | 'active' | 'ended';
export type StaffInvitesTab = 'pending' | 'accepted' | 'revoked';

/**
 * Páginas do console por cima da ferramenta: a Equipe (EQ2–EQ11b) e Minha conta (EN6), no histórico;
 * o voltar do sistema fecha a de cima. O link do convite criado fica só na memória da página, nunca no
 * histórico nem na URL.
 */
export type StaffConsolePage =
  | { view: 'people'; status?: StaffMemberStatus }
  | { view: 'person'; uid: string }
  | { view: 'offboard'; uid: string; name: string }
  | {
      view: 'endRole';
      uid: string;
      name: string;
      grantId: string;
      roleId: StaffRoleId;
      group: string;
    }
  | { view: 'propose'; uid: string; name: string }
  | { view: 'groups' }
  | { view: 'group'; groupId: string }
  | { view: 'groupForm'; groupId?: string }
  | { view: 'roles' }
  | { view: 'role'; roleId: StaffRoleId }
  | { view: 'grants'; tab?: StaffGrantsTab }
  | { view: 'decide'; grantId: string }
  | { view: 'invites'; tab?: StaffInvitesTab }
  | { view: 'invite'; groupId?: string }
  | { view: 'inviteCreated'; email: string; expiresAt: string; link: string }
  | { view: 'revokeInvite'; inviteId: string }
  | { view: 'review' }
  | {
      view: 'reviewRemove';
      grantId: string;
      roleId: StaffRoleId;
      name: string;
      group: string;
    }
  | { view: 'account' }
  | { view: 'accountRoles' }
  | { view: 'accountTrainings' }
  | { view: 'accountDeclarations' }
  | { view: 'accountPreferences' };

/** O que as páginas pedem a quem monta a pilha (rotas do console, fora do domínio). */
export interface StaffConsoleStackActions {
  /** Abre o Antes de começar, onde se faz o termo, a LGPD e os treinamentos. */
  openBefore: () => void;
}

export const staffConsolePages = createPageStack<StaffConsolePage>('console');

/** Abre uma página por cima da ferramenta (do Início, dos atalhos "Para você", de Minha conta). */
export function openStaffConsolePage(page: StaffConsolePage): void {
  staffConsolePages.push(page);
}
