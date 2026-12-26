import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { stableErrorCode } from '../utils/stableErrorCode';

/** Preço da escolha calculado pelo servidor, com o cupom conferido (D56). */
export interface PurchaseQuote {
  subtotalMinor: number;
  discountMinor: number;
  serviceFeeMinor: number;
  /** Sem a taxa de transação, que depende da forma de pagar (D57). */
  totalMinor: number;
  promo: { code: string; percentage: number | null } | null;
}

/** O cupom existe e vale, mas não desconta nada desta escolha. */
export const PROMO_NOT_FOR_CHOICE = 'PROMO_NOT_FOR_CHOICE';

const REQUOTE_DELAY_MS = 400;
const MIN_CODE_LENGTH = 3;

interface PromoState {
  text: string;
  quote: PurchaseQuote | null;
  /** Código do motivo da recusa; a tela traduz. */
  error: string | null;
  checking: boolean;
}

const EMPTY: PromoState = { text: '', quote: null, error: null, checking: false };

/**
 * Cupom conferido na hora, antes de reservar (D56). `choice` é a escolha em texto: mudou com um cupom
 * aplicado, o preço é pedido de novo.
 */
export function usePromoCode({
  choice,
  quote,
}: {
  choice: string;
  quote: (promoCode: string) => Promise<PurchaseQuote>;
}) {
  const [state, setState] = useState<PromoState>(EMPTY);
  const round = useRef(0);

  const check = async (code: string): Promise<boolean> => {
    const mine = ++round.current;
    if (code.length < MIN_CODE_LENGTH) {
      setState((previous) => ({ ...previous, quote: null, error: 'PROMO_INVALID' }));
      return false;
    }
    setState((previous) => ({ ...previous, checking: true, error: null }));
    try {
      const answer = await quote(code);
      if (mine !== round.current) return false;
      const applied = answer.promo !== null && answer.discountMinor > 0;
      setState((previous) => ({
        text: applied ? (answer.promo?.code ?? code) : previous.text,
        quote: applied ? answer : null,
        error: applied ? null : PROMO_NOT_FOR_CHOICE,
        checking: false,
      }));
      return applied;
    } catch (err: unknown) {
      if (mine !== round.current) return false;
      setState((previous) => ({
        ...previous,
        quote: null,
        error: stableErrorCode(err),
        checking: false,
      }));
      return false;
    }
  };

  /** O servidor recusou o cupom ao reservar (acabou nesse meio-tempo): o motivo volta para o campo. */
  const refuse = useCallback(
    (error: string) => setState((previous) => ({ ...previous, quote: null, error })),
    []
  );

  const applied = state.quote?.promo ?? null;
  const again = useEffectEvent(() => {
    if (applied) void check(applied.code);
  });
  const seen = useRef(choice);
  useEffect(() => {
    if (seen.current === choice) return;
    seen.current = choice;
    const timer = setTimeout(again, REQUOTE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [choice]);

  return {
    ...state,
    applied,
    setText: (text: string) =>
      setState((previous) => ({
        ...previous,
        text: text
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 20),
        error: null,
      })),
    apply: () => (state.text ? check(state.text) : Promise.resolve(false)),
    remove: () => {
      round.current += 1;
      setState(EMPTY);
    },
    refuse,
    /** Cupom digitado e esquecido: confere antes de seguir. `false` quando ele não vale. */
    settle: async () => (state.text && !applied ? check(state.text) : true),
  };
}

export type PromoCodeState = ReturnType<typeof usePromoCode>;
