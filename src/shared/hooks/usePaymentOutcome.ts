import { useCallback, useEffect, useState } from 'react';

const POLL_MS = 3_000;
/** Depois disso a tela avisa que o banco está demorando (D52) e consulta com menos frequência. */
const SLOW_AFTER_MS = 2 * 60_000;
const SLOW_POLL_MS = 10_000;
const MAX_FAILURES = 3;

/**
 * Em que ponto está o pagamento de uma compra, decidido pelo servidor (D52). `closed`: a compra já
 * seguiu outro caminho (reembolsada, cancelada).
 */
export type PaymentOutcome =
  'confirming' | 'confirmed' | 'declined' | 'expired' | 'late_refund' | 'closed';

/** Resposta de `GET /api/…/:id/payment-status`, igual para ingressos e reservas. */
export interface PurchasePaymentStatus {
  id: string;
  /** Número da compra (AGENTS.md §9.6). */
  code: string;
  outcome: PaymentOutcome;
  itemId: string;
  title: string;
  totalMinor: number;
  expiresAt: string | null;
  serverNow: string;
  timeZone: string | null;
  city: string | null;
}

const FINAL = new Set<PaymentOutcome>(['confirmed', 'expired', 'late_refund', 'closed']);

export function isFinalOutcome(outcome: PaymentOutcome | undefined): boolean {
  return outcome !== undefined && FINAL.has(outcome);
}

export interface PaymentOutcomeState {
  status: PurchasePaymentStatus | null;
  /** Fim do prazo para pagar no relógio do aparelho. */
  deadlineAt: number | null;
  slow: boolean;
  failed: boolean;
}

const INITIAL: PaymentOutcomeState = {
  status: null,
  deadlineAt: null,
  slow: false,
  failed: false,
};

function deadlineOf({ expiresAt, serverNow }: PurchasePaymentStatus): number | null {
  if (!expiresAt) return null;
  return Date.now() + new Date(expiresAt).getTime() - new Date(serverNow).getTime();
}

/**
 * Consulta o pagamento até ele terminar: a cada 3 s por 2 min e depois a cada 10 s, só com a tela
 * visível. `paying`: o formulário está aberto, e a consulta só percebe um pagamento feito por fora
 * (o QR do Pix lido no app do banco).
 */
export function usePaymentOutcome(
  load: () => Promise<PurchasePaymentStatus>,
  { paying }: { paying: boolean }
) {
  const [state, setState] = useState<PaymentOutcomeState>(INITIAL);
  const [round, setRound] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `round` recomeça a consulta (`refresh`).
  useEffect(() => {
    let active = true;
    let running = false;
    let finished = false;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();

    const plan = (delayMs: number) => {
      clearTimeout(timer);
      timer = setTimeout(run, delayMs);
    };

    async function run() {
      if (running || finished || document.visibilityState === 'hidden') return;
      running = true;
      try {
        const status = await load();
        if (!active) return;
        failures = 0;
        finished = FINAL.has(status.outcome);
        const slow = !paying && Date.now() - startedAt >= SLOW_AFTER_MS;
        const deadlineAt = deadlineOf(status);
        setState({ status, deadlineAt, slow, failed: false });
        if (finished) return;
        if (!paying && status.outcome === 'declined') {
          // Recusado só muda quando o prazo acaba.
          plan(Math.max((deadlineAt ?? 0) - Date.now() + 1_000, SLOW_POLL_MS));
        } else {
          plan(slow || paying ? SLOW_POLL_MS : POLL_MS);
        }
      } catch {
        if (!active) return;
        failures += 1;
        setState((previous) => ({
          ...previous,
          slow: !paying && Date.now() - startedAt >= SLOW_AFTER_MS,
          failed: previous.status === null && failures >= MAX_FAILURES,
        }));
        plan(failures >= MAX_FAILURES ? SLOW_POLL_MS : POLL_MS);
      } finally {
        running = false;
      }
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') void run();
    };
    document.addEventListener('visibilitychange', onVisible);
    void run();
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load, paying, round]);

  /** Recomeça do "confirmando": pagamento enviado agora ou nova tentativa de consultar. */
  const refresh = useCallback(() => {
    setState((previous) => ({
      ...previous,
      slow: false,
      failed: false,
      status: previous.status && { ...previous.status, outcome: 'confirming' },
    }));
    setRound((value) => value + 1);
  }, []);

  return { ...state, refresh };
}
