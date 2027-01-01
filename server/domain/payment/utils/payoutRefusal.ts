import type {
  PayoutEntry,
  PayoutRefusal,
  PayoutRefusalReason,
  StuckPayout,
} from '../types/payoutEntry';

/** Antes disso o app ainda tenta sozinho: uma queda do Stripe ou um documento em análise se resolve. */
const STUCK_AFTER_MS = 24 * 60 * 60 * 1000;

export function isStuck(refusal: PayoutRefusal, now: Date): boolean {
  return now.getTime() - Date.parse(refusal.since) >= STUCK_AFTER_MS;
}

/** Parado pela conta de quem recebe, e não pela nossa. */
export function isAccountRefusal({ refusal }: StuckPayout): boolean {
  return refusal.reason === 'account';
}

/**
 * O Stripe guarda por pelo menos 24 h a resposta de cada chave, inclusive a recusa: com a mesma, a conta
 * corrigida continuaria recusada. Sem resposta dele, a chave fica, porque a transferência pode existir.
 * Referência: https://docs.stripe.com/error-low-level#idempotency
 */
export function transferKeyOf(entry: PayoutEntry): string {
  const refused = entry.transfersRefused ?? 0;
  return refused > 0 ? `tr_${entry.id}_${refused}` : `tr_${entry.id}`;
}

export interface TransferRefusal {
  reason: PayoutRefusalReason;
  code: string;
  /** O Stripe respondeu a este pedido: só a resposta garante que nada foi transferido e gasta a chave. */
  answered: boolean;
}

/** `attempted`: a entrada como estava ao pedir; duas rodadas juntas contam a mesma recusa uma vez. */
export function afterRefusal(
  current: PayoutEntry,
  attempted: PayoutEntry,
  { reason, code, answered }: TransferRefusal,
  now: Date
): PayoutEntry | null {
  if (current.status !== 'pending') return null;
  const at = now.toISOString();
  const before = current.transferRefusal;
  const refused = attempted.transfersRefused ?? 0;
  const spentKey = answered && (current.transfersRefused ?? 0) === refused;
  return {
    ...current,
    // Uma queda no meio não apaga o motivo que o Stripe já deu.
    transferRefusal:
      before && reason === 'unknown' ? before : { since: before?.since ?? at, reason, code },
    ...(spentKey ? { transfersRefused: refused + 1 } : {}),
    updatedAt: at,
  };
}

export function afterTransfer(
  current: PayoutEntry,
  now: Date,
  transferId: string | null,
  offsetMinor: number
): PayoutEntry {
  const { transferRefusal: _solved, ...entry } = current;
  const at = now.toISOString();
  return {
    ...entry,
    status: 'released',
    ...(transferId ? { transferId } : {}),
    ...(offsetMinor > 0 ? { offsetMinor } : {}),
    releasedAt: at,
    updatedAt: at,
  };
}
