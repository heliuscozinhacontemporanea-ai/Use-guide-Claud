import type { PayoutEntry } from '../types/payoutEntry';

export interface PayoutEntryRepositoryPort {
  /** Cria só se ainda não existir; devolve a entrada gravada. */
  createIfAbsent(entry: PayoutEntry): Promise<PayoutEntry>;
  get(id: string): Promise<PayoutEntry | null>;
  /** Várias entradas pelo ID; as que não existem ficam de fora. */
  getMany(ids: string[]): Promise<PayoutEntry[]>;
  getByPaymentIntentId(paymentIntentId: string): Promise<PayoutEntry | null>;
  /** Entradas `pending` com `releaseAt` até `nowIso`, mais antigas primeiro; `cursor` é o ID da última da página. */
  listDue(nowIso: string, limit: number, cursor?: string): Promise<PayoutEntry[]>;
  /** Extrato dos CNPJs, mais recentes primeiro; `cursor` é o ID da última entrada da página. */
  listByAccountKeys(accountKeys: string[], limit: number, cursor?: string): Promise<PayoutEntry[]>;
  /** Entradas ainda não pagas (`pending` e `on_hold`) dos CNPJs, pela data de liberação. */
  listOpenByAccountKeys(accountKeys: string[], limit: number): Promise<PayoutEntry[]>;
  /** Entradas pagas (`released`) dos CNPJs desde `sinceIso`, das mais recentes para as antigas. */
  listReleasedSince(accountKeys: string[], sinceIso: string, limit: number): Promise<PayoutEntry[]>;
  /** Entradas sem o dia em que o Stripe libera o dinheiro. */
  listWithoutSettlement(limit: number): Promise<PayoutEntry[]>;
  /** Lê, aplica a mudança e grava na mesma transação; `null` deixa como está. */
  update(
    id: string,
    change: (current: PayoutEntry) => PayoutEntry | null
  ): Promise<PayoutEntry | null>;
}
