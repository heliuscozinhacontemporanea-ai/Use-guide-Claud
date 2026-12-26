import { createPageStack } from '../../../ui/hooks/pageStack';

/** Páginas por cima de Sistema (o que fazer quando os avisos param) e de Financeiro (compras por etapa). */
export type PaymentMonitorPage = { view: 'procedure' } | { view: 'purchaseSteps' };

export const paymentMonitorPages = createPageStack<PaymentMonitorPage>('paymentMonitor');
