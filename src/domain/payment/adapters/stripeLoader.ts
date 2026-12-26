import type { Stripe } from '@stripe/stripe-js';
import { loadStripe } from '@stripe/stripe-js/pure';

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

/** Sem a chave publicável a tela avisa que o pagamento online está indisponível. */
export const isStripeConfigured = Boolean(publishableKey);

let pending: Promise<Stripe | null> | null = null;
let loaded: Stripe | null = null;

/**
 * Baixa o Stripe.js só quando a etapa de pagamento abre (decisão de 2026-11-29): o pacote `pure` não
 * injeta o script ao ser importado. O `loadStripe` já tenta duas vezes; se ainda assim falhar, a
 * próxima chamada (botão "Tentar de novo") começa do zero.
 */
export function getStripe(): Promise<Stripe | null> {
  if (!publishableKey) return Promise.resolve(null);
  // O selo de testes do Stripe cobria o botão de pagar no celular.
  pending ??= loadStripe(publishableKey, {
    developerTools: { assistant: { enabled: false } },
  }).then(
    (stripe) => {
      loaded = stripe;
      return stripe;
    },
    (error: unknown) => {
      pending = null;
      throw error;
    }
  );
  return pending;
}

/**
 * O Stripe já carregado, para o `Elements`. Com a promessa no lugar dele, o react-stripe-js 8 não cria os
 * campos no StrictMode do React 19 (desenvolvimento): o segundo cálculo do estado volta vazio.
 */
export function loadedStripe(): Stripe | null {
  return loaded;
}
