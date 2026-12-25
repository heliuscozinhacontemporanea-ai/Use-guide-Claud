import Stripe from 'stripe';
import { PaymentDomainError } from '../errors/paymentDomainError';

// O Hosting corta em 60 s (AGENTS.md §2.3): uma tentativa e uma repetição cabem nesse tempo. A repetição
// é segura porque toda escrita leva chave de idempotência (§8.5).
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_NETWORK_RETRIES = 1;

/** Falhas do serviço ou da nossa conta, e não do pedido: quem usa o app só pode tentar mais tarde. */
const OUTAGE_ERRORS = new Set([
  'StripeConnectionError',
  'StripeAPIError',
  'StripeRateLimitError',
  'StripeAuthenticationError',
  'StripePermissionError',
]);

function unavailable(): PaymentDomainError {
  return new PaymentDomainError(
    'SERVICE_UNAVAILABLE',
    'O pagamento está indisponível agora. Tente de novo em alguns minutos.',
    503
  );
}

/** Cliente criado na primeira chamada (AGENTS.md §2.2.4); sem a chave, só o pagamento fica fora do ar. */
export function lazyStripe(explicitSecretKey?: string): () => Stripe {
  let client: Stripe | null = null;
  return () => {
    if (client) return client;
    const secretKey = explicitSecretKey || process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      console.error({ domain: 'payment', operation: 'stripeClient' }, 'STRIPE_SECRET_KEY ausente');
      throw unavailable();
    }
    client = new Stripe(secretKey, {
      timeout: REQUEST_TIMEOUT_MS,
      maxNetworkRetries: MAX_NETWORK_RETRIES,
    });
    return client;
  };
}

/** Chamada ao Stripe: queda ou chave recusada vira 503 com código estável; o resto segue como veio. */
export async function callStripe<T>(operation: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error: unknown) {
    const { type, code, requestId } = (error ?? {}) as Record<string, unknown>;
    if (code === 'charge_disputed') {
      throw new PaymentDomainError(
        'PAYMENT_DISPUTED',
        'Esta compra foi contestada no banco e não pode ser reembolsada por aqui.',
        409
      );
    }
    if (typeof type !== 'string' || !OUTAGE_ERRORS.has(type)) throw error;
    console.error({ domain: 'payment', operation }, 'Stripe indisponível', { type, requestId });
    throw unavailable();
  }
}
