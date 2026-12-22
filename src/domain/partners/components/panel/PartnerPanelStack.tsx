import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { type PageStack, usePageStack } from '../../../../ui/hooks/pageStack';
import { PushStack } from '../../../../ui/layouts/stack/PushStack';
import type {
  StackAction,
  StackEntry,
  StackPageWidth,
} from '../../../../ui/layouts/stack/stackTypes';
import type { PanelPage } from '../../hooks/usePanelNavigation';

const WIDE_PAGES = new Set<PanelPage['view']>([
  'place',
  'event',
  'reports',
  'reports-profile',
  'report',
  'accounts',
  'account',
]);

/** Formulário e lista de ações ficam estreitos; números e lotes lado a lado usam a largura do painel. */
function panelPageWidth(page: PanelPage): StackPageWidth {
  const tickets = page.view === 'event-section' && page.section === 'tickets';
  return tickets || WIDE_PAGES.has(page.view) ? 'content' : 'form';
}

/**
 * O painel com as páginas abertas por cima (D33): só este componente acompanha a pilha. Abrir ou
 * fechar uma página não redesenha o painel; `root` é o mesmo elemento de antes e o React o reaproveita.
 */
export function PartnerPanelStack({
  stack,
  root,
  renderPage,
}: {
  stack: PageStack<PanelPage>;
  root: ReactNode;
  renderPage: (page: PanelPage) => { title: string; content: ReactNode; action?: StackAction };
}) {
  const { t } = useTranslation();
  const pages = usePageStack(stack);
  const entries: StackEntry[] = [
    { key: 'panel', navBar: false, bare: true, render: () => root },
    ...pages.map((page, index) => {
      const { title, content, action } = renderPage(page);
      return {
        key: `${page.view}-${index}`,
        title,
        action,
        navBar: true,
        width: panelPageWidth(page),
        render: () => content,
      };
    }),
  ];
  return <PushStack entries={entries} backLabel={t('settings.back')} onBack={stack.back} />;
}
