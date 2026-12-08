import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { usePageStack } from '../../../ui/hooks/pageStack';
import { NAV_BAR_HEIGHT } from '../../../ui/layouts/stack/StackNavBar';
import type { StackEntry } from '../../../ui/layouts/stack/stackTypes';
import { ScreenFallback } from '../../../ui/lazy/DelayedFallback';
import { lazyNamed } from '../../../ui/lazy/lazyNamed';
import { prefetchChunk } from '../../../ui/lazy/loadChunk';
import { auditPages } from './auditPages';

const loadEntryPage = () => import('./AuditEntryPage');
const AuditEntryPage = lazyNamed(loadEntryPage, 'AuditEntryPage');

/** A lista abriu: a próxima tela provável é uma entrada (DESIGN.md P12). */
export function prefetchAuditEntryPage(): void {
  prefetchChunk(loadEntryPage);
}

/** Entradas da Auditoria abertas por cima da lista (AU2), para quem monta a pilha do console. */
export function useAuditConsoleStack(): {
  entries: StackEntry[];
  back: () => void;
  closeAll: () => Promise<void>;
} {
  const { t } = useTranslation();
  const pages = usePageStack(auditPages);
  const entries = pages.map(
    (page, index): StackEntry => ({
      key: `audit-${index}-${page.view}`,
      title: t('auditEntry.title'),
      navBar: true,
      bare: true,
      render: () => (
        <Suspense
          fallback={
            <div
              className="w-full max-w-md mx-auto px-4 md:px-6"
              style={{ paddingTop: NAV_BAR_HEIGHT + 8 }}
            >
              <ScreenFallback className="pt-2" />
            </div>
          }
        >
          <AuditEntryPage entry={page.entry} />
        </Suspense>
      ),
    })
  );
  return { entries, back: () => auditPages.back(), closeAll: () => auditPages.closeAll() };
}
