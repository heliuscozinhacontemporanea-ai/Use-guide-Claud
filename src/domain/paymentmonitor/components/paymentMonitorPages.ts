import { createPageStack } from '../../../ui/hooks/pageStack';

/** Página aberta por cima de Sistema: o que fazer quando os avisos param. */
export type PaymentMonitorPage = { view: 'procedure' };

export const paymentMonitorPages = createPageStack<PaymentMonitorPage>('paymentMonitor');
