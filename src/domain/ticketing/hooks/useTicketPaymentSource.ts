import { useMemo, useRef } from 'react';
import type { PurchasePaymentSource } from '../../../ui/components/purchases/PurchaseOutcomeView';
import { confirmTicketOrderPaymentReturnUseCase } from '../application/usecases/confirmTicketOrderPaymentReturnUseCase';
import { createTicketOrderPaymentIntentUseCase } from '../application/usecases/createTicketOrderPaymentIntentUseCase';
import { expireTicketOrderUseCase } from '../application/usecases/expireTicketOrderUseCase';
import { getTicketOrderPaymentStatusUseCase } from '../application/usecases/getTicketOrderPaymentStatusUseCase';
import { payTicketOrderUseCase } from '../application/usecases/payTicketOrderUseCase';

const NOTHING_TO_PAY = new Set(['succeeded', 'processing']);

/** Consulta e retomada do pagamento de um pedido de ingresso. */
export function useTicketPaymentSource(
  orderId: string,
  returnedPaymentIntentId?: string
): PurchasePaymentSource {
  const toSettle = useRef(returnedPaymentIntentId);
  return useMemo(
    () => ({
      load: async () => {
        const paymentIntentId = toSettle.current;
        if (paymentIntentId) {
          toSettle.current = undefined;
          // O webhook é a fonte da verdade (AGENTS.md §8.4); a confirmação no retorno só adianta a tela.
          await confirmTicketOrderPaymentReturnUseCase(orderId, { paymentIntentId }).catch(
            () => undefined
          );
        }
        return getTicketOrderPaymentStatusUseCase(orderId);
      },
      resume: async () => {
        const intent = await createTicketOrderPaymentIntentUseCase(orderId);
        if (!intent.checkout || NOTHING_TO_PAY.has(intent.status)) return null;
        return { checkout: intent.checkout };
      },
      pay: (input) => payTicketOrderUseCase(orderId, input),
      expire: () => expireTicketOrderUseCase(orderId),
      settle: (paymentIntentId) => {
        toSettle.current = paymentIntentId;
      },
    }),
    [orderId]
  );
}
