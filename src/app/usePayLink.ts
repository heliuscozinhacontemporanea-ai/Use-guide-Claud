import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

/** Parâmetro do aviso de compra (D56): qual compra abrir em Compras. */
export const PAY_PARAM = 'pay';

const PURCHASE = /^(ticket_order|booking):([\w-]{1,128})$/;

export interface PayTarget {
  referenceType: 'ticket_order' | 'booking';
  referenceId: string;
}

/** Compra lida da URL; valor fora do formato é ignorado (a URL vem de fora do app). */
export function readPayTarget(value: string | null): PayTarget | null {
  const [, referenceType, referenceId = ''] = PURCHASE.exec(value ?? '') ?? [];
  return referenceType
    ? { referenceType: referenceType as PayTarget['referenceType'], referenceId }
    : null;
}

/**
 * Compra que o aviso manda abrir. Sai da URL antes de abrir: recarregar não repete, e a página de pagar
 * entra no histórico depois da troca do endereço.
 */
export function usePayLink() {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const inUrl = params.get(PAY_PARAM);
  const [target, setTarget] = useState<PayTarget | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: só o valor da URL decide; o resto muda a cada render.
  useEffect(() => {
    if (inUrl === null) return;
    setTarget(readPayTarget(inUrl));
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete(PAY_PARAM);
        return next;
      },
      { replace: true, state }
    );
  }, [inUrl]);

  return { target: inUrl === null ? target : null, done: () => setTarget(null) };
}
