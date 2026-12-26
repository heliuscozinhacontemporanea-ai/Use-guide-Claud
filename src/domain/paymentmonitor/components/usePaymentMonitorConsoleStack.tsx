import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { usePageStack } from '../../../ui/hooks/pageStack';
import { NAV_BAR_HEIGHT } from '../../../ui/layouts/stack/StackNavBar';
import type { StackEntry } from '../../../ui/layouts/stack/stackTypes';
import { ScreenFallback } from '../../../ui/lazy/DelayedFallback';
import { lazyNamed } from '../../../ui/lazy/lazyNamed';
import { type PaymentMonitorPage, paymentMonitorPages } from './paymentMonitorPages';

// Só para quem abre: a casca do console baixa este arquivo na entrada (DESIGN.md P11).
const StripeProcedurePage = lazyNamed(() => import('./StripeProcedurePage'), 'StripeProcedurePage');
const PurchaseStepsPage = lazyNamed(() => import('./PurchaseStepsPage'), 'PurchaseStepsPage');

const PAGES: Record<PaymentMonitorPage['view'], { title: string; Page: () => React.ReactNode }> = {
  procedure: { title: 'paymentMonitor.procedure.page', Page: () => <StripeProcedurePage /> },
  purchaseSteps: { title: 'paymentMonitor.steps.title', Page: () => <PurchaseStepsPage /> },
};

/** Páginas de Sistema e de Financeiro, para quem monta a pilha do console. */
export function usePaymentMonitorConsoleStack(): {
  entries: StackEntry[];
  back: () => void;
  closeAll: () => Promise<void>;
} {
  const { t } = useTranslation();
  const entries = usePageStack(paymentMonitorPages).map(({ view }, index): StackEntry => {
    const { title, Page } = PAGES[view];
    return {
      key: `payment-monitor-${index}-${view}`,
      title: t(title),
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
          <Page />
        </Suspense>
      ),
    };
  });
  return {
    entries,
    back: () => paymentMonitorPages.back(),
    closeAll: () => paymentMonitorPages.closeAll(),
  };
}
