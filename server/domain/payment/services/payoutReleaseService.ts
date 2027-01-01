import { PayoutTransferRefusedError } from '../errors/payoutTransferRefusedError';
import type { PayoutEntryRepositoryPort } from '../ports/payoutEntryRepositoryPort';
import type { PayoutTransferPort } from '../ports/payoutTransferPort';
import type { PayoutEntry, StuckPayout } from '../types/payoutEntry';
import {
  afterRefusal,
  afterTransfer,
  isStuck,
  type TransferRefusal,
  transferKeyOf,
} from '../utils/payoutRefusal';
import type { DebtService } from './debtService';

export interface ReleaseSummary {
  released: number;
  /** Conta do CNPJ ainda sem repasses habilitados: a entrada espera a próxima rodada. */
  waitingAccount: number;
  failed: number;
  /** Parados há mais de 24 h, para quem abre o caso e avisa o parceiro. */
  stuck: StuckPayout[];
  /** Viu todos os vencidos; senão, um repasse que não apareceu em `stuck` ainda pode estar parado. */
  complete: boolean;
}

/** Quem chama o job espera 50 s; o resto é para os casos e para o dia do dinheiro das vendas. */
const ROUND_MS = 30_000;

/** Consulta só o que o repasse precisa da conta do CNPJ (evita depender do serviço inteiro). */
export interface PayoutDestinationLookup {
  getPayoutDestination(accountKey: string): Promise<string | null>;
}

/** O Stripe já avisou que esta conta não recebe: pedir a transferência daria a mesma recusa. */
const ACCOUNT_PAUSED: TransferRefusal = {
  reason: 'account',
  code: 'payouts_disabled',
  answered: false,
};

function refusalOf(error: unknown): TransferRefusal {
  const code = error instanceof Error && 'code' in error ? String(error.code) : 'UNKNOWN';
  return error instanceof PayoutTransferRefusedError
    ? { reason: error.reason, code, answered: true }
    : { reason: 'unknown', code, answered: false };
}

/** Transfere os repasses vencidos (D14) e guarda há quanto tempo cada um é recusado (D57). */
export class PayoutReleaseService {
  constructor(
    private readonly entries: Pick<PayoutEntryRepositoryPort, 'listDue' | 'update'>,
    private readonly transfers: PayoutTransferPort,
    private readonly accounts: PayoutDestinationLookup,
    private readonly debts: Pick<DebtService, 'offsetFromPayout'>,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** Job de hora em hora: idempotente, pode rodar de novo sem transferir duas vezes. */
  async releaseDue(pageSize = 200): Promise<ReleaseSummary> {
    const startedAt = this.now();
    const summary: ReleaseSummary = {
      released: 0,
      waitingAccount: 0,
      failed: 0,
      stuck: [],
      complete: false,
    };
    const refusedAccounts = new Map<string, TransferRefusal>();
    let cursor: string | undefined;
    do {
      const page = await this.entries.listDue(startedAt.toISOString(), pageSize, cursor);
      for (const entry of page) {
        if (this.now().getTime() - startedAt.getTime() >= ROUND_MS) return summary;
        await this.releaseInto(summary, entry, refusedAccounts);
      }
      cursor = page.length === pageSize ? page.at(-1)?.id : undefined;
    } while (cursor);
    return { ...summary, complete: true };
  }

  private async releaseInto(
    summary: ReleaseSummary,
    entry: PayoutEntry,
    refusedAccounts: Map<string, TransferRefusal>
  ): Promise<void> {
    const refusal = refusedAccounts.get(entry.accountKey) ?? (await this.release(entry));
    if (!refusal) {
      summary.released += 1;
      return;
    }
    // A conta recusada numa venda é recusada em todas: não gasta a rodada perguntando de novo ao Stripe.
    if (refusal.reason === 'account') {
      refusedAccounts.set(entry.accountKey, { ...refusal, answered: false });
    }
    if (refusal.code === ACCOUNT_PAUSED.code) summary.waitingAccount += 1;
    else summary.failed += 1;
    const stuck = await this.recordRefusal(entry, refusal);
    if (stuck) summary.stuck.push(stuck);
  }

  /** `null`: saiu. Uma entrada com problema não pode travar as outras; a próxima rodada tenta de novo. */
  private async release(entry: PayoutEntry): Promise<TransferRefusal | null> {
    try {
      const destination = await this.accounts.getPayoutDestination(entry.accountKey);
      if (!destination) return ACCOUNT_PAUSED;
      await this.transfer(entry, destination);
      return null;
    } catch (error) {
      const refusal = refusalOf(error);
      console.error({ domain: 'payment', operation: 'payout.release' }, 'falhou', {
        entryId: entry.id,
        // O código diz o motivo da recusa (conta sem permissão, sem saldo); a mensagem pode trazer dados.
        code: refusal.code,
      });
      return refusal;
    }
  }

  private async transfer(entry: PayoutEntry, destination: string): Promise<void> {
    // Dívida vencida do CNPJ sai do repasse antes da transferência (D14).
    const offsetMinor = await this.debts.offsetFromPayout({
      accountKey: entry.accountKey,
      payoutEntryId: entry.id,
      availableMinor: entry.partnerAmountMinor,
    });
    const transferMinor = entry.partnerAmountMinor - offsetMinor;
    const transfer =
      transferMinor > 0
        ? await this.transfers.createTransfer({
            amountMinor: transferMinor,
            destinationAccountId: destination,
            sourceChargeId: entry.chargeId,
            transferGroup: entry.referenceId,
            idempotencyKey: transferKeyOf(entry),
            metadata: {
              referenceType: entry.referenceType,
              referenceId: entry.referenceId,
              payoutEntryId: entry.id,
            },
          })
        : null;
    await this.entries.update(entry.id, (current) =>
      current.status === 'pending'
        ? afterTransfer(current, this.now(), transfer?.transferId ?? null, offsetMinor)
        : null
    );
  }

  /** O repasse, se já passou das 24 h; sem conseguir gravar, a próxima rodada tenta de novo. */
  private async recordRefusal(
    entry: PayoutEntry,
    refusal: TransferRefusal
  ): Promise<StuckPayout | null> {
    const now = this.now();
    try {
      const saved = await this.entries.update(entry.id, (current) =>
        afterRefusal(current, entry, refusal, now)
      );
      const recorded = saved?.transferRefusal;
      if (saved?.status !== 'pending' || !recorded || !isStuck(recorded, now)) return null;
      return {
        accountKey: saved.accountKey,
        code: saved.code,
        amountMinor: saved.partnerAmountMinor,
        refusal: recorded,
      };
    } catch (error) {
      console.error({ domain: 'payment', operation: 'payout.refusal' }, 'Recusa não gravada', {
        entryId: entry.id,
        name: error instanceof Error ? error.name : 'unknown',
      });
      return null;
    }
  }
}
