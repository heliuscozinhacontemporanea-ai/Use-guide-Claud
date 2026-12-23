import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { usePageStack } from '../../../../ui/hooks/pageStack';
import type { StackEntry } from '../../../../ui/layouts/stack/stackTypes';
import { ScreenFallback } from '../../../../ui/lazy/DelayedFallback';
import { lazyNamed } from '../../../../ui/lazy/lazyNamed';
import { prefetchChunk } from '../../../../ui/lazy/loadChunk';
import type { ConsoleMe } from '../../types/staffConsole';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import {
  type StaffConsolePage,
  type StaffConsoleStackActions,
  staffConsolePages,
} from './staffConsolePages';

const loadPageView = () => import('./StaffConsolePageView');
const StaffConsolePageView = lazyNamed(loadPageView, 'StaffConsolePageView');

/** A Equipe abriu: a próxima tela provável é uma página da pilha (DESIGN.md P12). */
export function prefetchStaffConsolePages(): void {
  prefetchChunk(loadPageView);
}

function pageTitle(page: StaffConsolePage, t: (key: string) => string): string {
  switch (page.view) {
    case 'people':
      return t('people.title');
    case 'person':
      return t('person.title');
    case 'offboard':
      return t('person.offboard');
    case 'endRole':
      return t('endRole.submit');
    case 'propose':
      return t('propose.title');
    case 'groups':
      return t('groups.title');
    case 'group':
      return t('group.title');
    case 'groupForm':
      return t(page.groupId ? 'groupForm.editTitle' : 'groupForm.createTitle');
    case 'roles':
      return t('roles.title');
    case 'role':
      return t(`roleNames.${page.roleId}`);
    case 'grants':
      return t('grants.title');
    case 'decide':
      return t('decide.title');
    case 'invites':
      return t('invites.title');
    case 'invite':
      return t('inviteForm.title');
    case 'inviteCreated':
      return t('inviteCreated.title');
    case 'revokeInvite':
      return t('invites.cancel');
    case 'review':
    case 'reviewRemove':
      return t('review.title');
    case 'account':
      return t('account.title');
    case 'accountRoles':
      return t('account.roles');
    case 'accountTrainings':
      return t('account.trainings');
    case 'accountDeclarations':
      return t('accounts.title');
    case 'accountPreferences':
      return t('account.preferences');
  }
}

/**
 * Páginas abertas por cima da ferramenta (no celular, também por cima do Início): a Equipe e Minha
 * conta, cada uma com a barra do topo e o `<`. Quem monta a pilha põe estas entradas depois da raiz.
 */
export function useStaffConsoleStack(
  me: ConsoleMe,
  actions: StaffConsoleStackActions
): {
  entries: StackEntry[];
  back: () => void;
  closeAll: () => Promise<void>;
} {
  const { t } = useTranslation();
  const pages = usePageStack(staffConsolePages);
  const entries = pages.map(
    (page, index): StackEntry => ({
      key: `page-${index}-${page.view}`,
      title: pageTitle(page, t),
      navBar: true,
      bare: true,
      render: () => (
        <Suspense
          fallback={
            <ConsoleScreen>
              <ScreenFallback className="pt-2" />
            </ConsoleScreen>
          }
        >
          <StaffConsolePageView page={page} me={me} actions={actions} />
        </Suspense>
      ),
    })
  );
  return {
    entries,
    back: () => staffConsolePages.back(),
    closeAll: () => staffConsolePages.closeAll(),
  };
}
