import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { ConsoleScreen } from '../../../ui/console/ConsoleScreen';
import { usePageStack } from '../../../ui/hooks/pageStack';
import type { StackEntry } from '../../../ui/layouts/stack/stackTypes';
import { ScreenFallback } from '../../../ui/lazy/DelayedFallback';
import { lazyNamed } from '../../../ui/lazy/lazyNamed';
import { prefetchChunk } from '../../../ui/lazy/loadChunk';
import type { CaseworkSession } from '../types/caseworkSession';
import { type CaseworkPage, caseworkPages } from './caseworkPages';

const loadPageView = () => import('./CaseworkPageView');
const CaseworkPageView = lazyNamed(loadPageView, 'CaseworkPageView');

/** A lista ou a busca abriu: a próxima tela provável é um atendimento ou uma ficha (DESIGN.md P12). */
export function prefetchCaseworkPages(): void {
  prefetchChunk(loadPageView);
}

/** Na barra, onde a pessoa está; o que a página decide fica no título dela. */
function pageTitle(page: CaseworkPage, t: (key: string) => string): string {
  switch (page.view) {
    case 'record':
    case 'openReason':
      return t('casework.record.title');
    case 'reply':
      return t('casework.reply.title');
    default:
      return t('casework.page.title');
  }
}

/** Atendimentos, fichas e decisões por cima da ferramenta, para quem monta a pilha do console. */
export function useCaseworkConsoleStack(session: CaseworkSession): {
  entries: StackEntry[];
  back: () => void;
  closeAll: () => Promise<void>;
} {
  const { t } = useTranslation();
  const pages = usePageStack(caseworkPages);
  const entries = pages.map(
    (page, index): StackEntry => ({
      key: `casework-${index}-${page.view}`,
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
          <CaseworkPageView page={page} session={session} />
        </Suspense>
      ),
    })
  );
  return { entries, back: () => caseworkPages.back(), closeAll: () => caseworkPages.closeAll() };
}
