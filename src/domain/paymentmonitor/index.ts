// Fachada da conferência e da vigia dos pagamentos no console (AGENTS.md §5.2). Separada de `payment`, que é
// do app, para o console não baixar as telas de compra e o Stripe: só `src/console` monta estas.
export { PaymentChecksContent } from './components/PaymentChecksContent';
export { StripeWatchContent } from './components/StripeWatchContent';
export { usePaymentMonitorConsoleStack } from './components/usePaymentMonitorConsoleStack';
