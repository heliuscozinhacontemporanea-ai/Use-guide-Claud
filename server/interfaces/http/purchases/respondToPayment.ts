import type { Response } from 'express';
import type {
  PayPurchaseInput,
  PayPurchaseResult,
} from '../../../application/usecases/purchases/payPurchase';
import { publicAppUrl } from '../../../infrastructure/config/appUrl';
import { sendError } from '../../../infrastructure/http/sendError';
import { payPurchaseSchema } from './schemas/payPurchaseSchema';

/** Entrada e saída iguais no ingresso e na reserva; `pay` faz a posse e a cobrança. */
export async function respondToPayment(
  res: Response,
  body: unknown,
  pay: (input: PayPurchaseInput, appUrl: string) => Promise<PayPurchaseResult>
): Promise<Response> {
  const parsed = payPurchaseSchema.safeParse(body);
  if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Dados inválidos.');
  // O banco devolve a pessoa a este endereço depois da etapa dele.
  const appUrl = publicAppUrl();
  if (!appUrl) {
    return sendError(res, 503, 'SERVICE_UNAVAILABLE', 'O pagamento está indisponível agora.');
  }
  const result = await pay(parsed.data, appUrl);
  res.setHeader('Cache-Control', 'private, no-store');
  return res.status(200).json({ data: result });
}
