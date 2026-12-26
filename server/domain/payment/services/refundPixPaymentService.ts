import type { FieldEncryptionPort } from '../../../shared/kernel/fieldEncryption';
import { PaymentDomainError } from '../errors/paymentDomainError';
import {
  assertRecoveryStatus,
  partnerShareNotDue,
  recoveryAlreadyReturned,
  recoveryDisputed,
  recoveryNotFound,
  recoveryWrongStep,
} from '../errors/refundRecoveryErrors';
import type { RefundRecoveryRepositoryPort } from '../ports/refundRecoveryRepositoryPort';
import type { PixKeyKind, RefundRecovery } from '../types/refundRecovery';
import { eraseKeyAt, maskPixKey, normalizePixKey, withoutKey } from '../utils/refundRecoveryRules';
import type { RefundRecoveryInspector } from './refundRecoveryInspector';

const KEY_FIELD = 'pixKey';

/**
 * Pagamento por Pix à chave que a própria pessoa informou, o reembolso do comprador (D56) ou a parte do
 * parceiro (D57): uma pessoa pede, outra aprova vendo
 * só a chave coberta, e quem pediu paga e anota o código do comprovante. O papel de cada um é conferido pela
 * aplicação. Repetir um passo já dado não muda nada: se o caso não acompanhou, a nova tentativa o alcança.
 */
export class RefundPixPaymentService {
  constructor(
    private readonly recoveries: RefundRecoveryRepositoryPort,
    private readonly inspector: RefundRecoveryInspector,
    private readonly encryption: FieldEncryptionPort,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** A de outra pessoa responde como se não existisse (AGENTS.md §7.10). */
  async receiveKey(
    id: string,
    recipientUid: string,
    input: { kind: PixKeyKind; value: string }
  ): Promise<RefundRecovery> {
    const key = normalizePixKey(input.kind, input.value);
    if (!key) throw new PaymentDomainError('PIX_KEY_INVALID', 'Confira a chave Pix.', 422);
    const existing = await this.recoveries.get(id);
    if (!existing || existing.recipientUid !== recipientUid) throw recoveryNotFound();
    const value = await this.encryption.encrypt(key, { documentId: id, field: KEY_FIELD });
    const at = this.nowIso();
    return this.inspector.change(id, (current) => {
      // Enquanto ninguém pediu a aprovação, a pessoa ainda corrige a chave.
      assertRecoveryStatus(current, ['awaiting_key', 'key_received']);
      return {
        ...current,
        status: 'key_received',
        pixKey: { kind: input.kind, value, masked: maskPixKey(input.kind, key), receivedAt: at },
        updatedAt: at,
      };
    });
  }

  /** O nome na conta é de outra pessoa, ou a chave não existe: quem recebe informa outra. */
  async askAnotherKey(id: string): Promise<RefundRecovery> {
    const at = this.nowIso();
    return this.inspector.change(id, (current) => {
      if (current.status === 'awaiting_key' && current.keyRefusedAt) return null;
      assertRecoveryStatus(current, ['key_received', 'approved']);
      return {
        ...current,
        status: 'awaiting_key',
        pixKey: null,
        approval: null,
        keyRefusedAt: at,
        updatedAt: at,
      };
    });
  }

  async request(id: string, staffUid: string): Promise<RefundRecovery> {
    await this.assertPayable(await this.inspector.refreshAmount(await this.inspector.required(id)));
    const at = this.nowIso();
    return this.inspector.change(id, (current) => {
      if (current.status === 'approval_pending' && current.approval?.requestedBy === staffUid) {
        return null;
      }
      assertRecoveryStatus(current, ['key_received', 'retry']);
      if (!current.pixKey?.value) throw recoveryWrongStep();
      return {
        ...current,
        status: 'approval_pending',
        approval: { requestedBy: staffUid, requestedAt: at },
        updatedAt: at,
      };
    });
  }

  /** `alone`: só uma pessoa tem o papel que aprova, e ela confirmou a segunda etapa (AGENTS.md §7.11). */
  async decide(
    id: string,
    staffUid: string,
    decision: { approve: boolean; alone: boolean }
  ): Promise<RefundRecovery> {
    if (decision.approve) await this.assertPayable(await this.inspector.required(id));
    const at = this.nowIso();
    return this.inspector.change(id, (current) => {
      const alreadyDecided = decision.approve
        ? current.status === 'approved' && current.approval?.decidedBy === staffUid
        : current.status === 'key_received' && !current.approval;
      if (alreadyDecided) return null;
      assertRecoveryStatus(current, ['approval_pending']);
      if (!current.approval) throw recoveryWrongStep();
      if (decision.approve && current.approval.requestedBy === staffUid && !decision.alone) {
        throw new PaymentDomainError(
          'RECOVERY_SAME_PERSON',
          'Outra pessoa precisa aprovar este pagamento.',
          403
        );
      }
      return {
        ...current,
        status: decision.approve ? 'approved' : 'key_received',
        approval: decision.approve
          ? { ...current.approval, decidedBy: staffUid, decidedAt: at }
          : null,
        updatedAt: at,
      };
    });
  }

  async revealKey(id: string): Promise<{ kind: PixKeyKind; value: string }> {
    const recovery = await this.inspector.required(id);
    assertRecoveryStatus(recovery, ['approved']);
    if (!recovery.pixKey?.value) throw recoveryWrongStep();
    const value = await this.encryption.decrypt(recovery.pixKey.value, {
      documentId: id,
      field: KEY_FIELD,
    });
    return { kind: recovery.pixKey.kind, value };
  }

  /** O repasse continua retido: quem chama desconta o valor e só depois solta a venda. */
  async markPaid(id: string, staffUid: string, transactionCode: string): Promise<RefundRecovery> {
    if (await this.recoveries.isTransactionCodeUsed(transactionCode, id)) {
      throw new PaymentDomainError(
        'RECOVERY_CODE_USED',
        'Este código já está em outro pagamento.',
        409
      );
    }
    const paidAt = this.now();
    const at = paidAt.toISOString();
    return this.inspector.change(id, (current) => {
      // Repetir depois de uma falha no meio do caminho só termina o que faltou.
      if (current.status === 'paid' && current.payment?.transactionCode === transactionCode) {
        return null;
      }
      assertRecoveryStatus(current, ['approved']);
      return {
        ...current,
        status: 'paid',
        payment: { paidBy: staffUid, paidAt: at, transactionCode },
        eraseKeyAt: eraseKeyAt(paidAt),
        finishedAt: at,
        updatedAt: at,
      };
    });
  }

  /** Job diário: a chave some 30 dias depois do pagamento (AGENTS.md §7.6). */
  async eraseExpiredKeys(limit = 200): Promise<number> {
    const at = this.nowIso();
    const due = await this.recoveries.listKeysToErase(at, limit);
    for (const { id } of due) {
      await this.inspector.change(id, (current) => ({
        ...current,
        ...withoutKey(current),
        updatedAt: at,
      }));
    }
    return due.length;
  }

  private async assertPayable(recovery: RefundRecovery): Promise<void> {
    const { checks } = await this.inspector.inspect(recovery);
    if (!checks.notDisputed) throw recoveryDisputed();
    if (recovery.source.kind === 'partner_share') {
      if (!checks.noOtherRefund || !checks.returnedToBalance) throw partnerShareNotDue();
      return;
    }
    if (!checks.noOtherRefund) throw recoveryAlreadyReturned();
    if (!checks.returnedToBalance) {
      throw new PaymentDomainError(
        'RECOVERY_NOT_RETURNED',
        'O valor ainda não voltou ao saldo do Use Guide.',
        409
      );
    }
  }

  private nowIso(): string {
    return this.now().toISOString();
  }
}
