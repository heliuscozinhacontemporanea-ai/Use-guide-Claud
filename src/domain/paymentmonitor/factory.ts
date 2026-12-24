import { HttpPaymentMonitorApi } from './adapters/httpPaymentMonitorApi';
import type { PaymentMonitorApiPort } from './ports/paymentMonitorApiPort';

let api: PaymentMonitorApiPort | null = null;

/** Criado na primeira chamada (AGENTS.md §2.2.4, §5.7). */
export function getPaymentMonitorApi(): PaymentMonitorApiPort {
  api ??= new HttpPaymentMonitorApi();
  return api;
}
