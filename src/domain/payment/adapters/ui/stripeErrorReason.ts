import type { StripeError } from '@stripe/stripe-js';

/** Só a recusa do cartão e o campo errado têm texto para quem paga; o resto é mensagem técnica em inglês. */
export const cardReason = ({ type, message }: StripeError): string | undefined =>
  type === 'card_error' || type === 'validation_error' ? message : undefined;
