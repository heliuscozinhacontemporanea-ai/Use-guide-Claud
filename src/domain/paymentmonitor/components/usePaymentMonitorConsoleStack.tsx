import { useTranslation } from 'react-i18next';
import { usePageStack } from '../../../ui/hooks/pageStack';
import type { StackEntry } from '../../../ui/layouts/stack/stackTypes';
import { paymentMonitorPages } from './paymentMonitorPages';
import { StripeProcedurePage } from './StripeProcedurePage';

/** Páginas de Sistema, para quem monta a pilha do console. */
export function usePaymentMonitorConsoleStack(): {
  entries: StackEntry[];
  back: () => void;
  closeAll: () => Promise<void>;
} {
  const { t } = useTranslation();
  const entries = usePageStack(paymentMonitorPages).map(
    (page, index): StackEntry => ({
      key: `payment-monitor-${index}-${page.view}`,
      title: t('paymentMonitor.procedure.page'),
      navBar: true,
      bare: true,
      render: () => <StripeProcedurePage />,
    })
  );
  return {
    entries,
    back: () => paymentMonitorPages.back(),
    closeAll: () => paymentMonitorPages.closeAll(),
  };
}
