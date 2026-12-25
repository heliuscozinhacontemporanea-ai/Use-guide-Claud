import type { SupportCase } from '../../../../../domain/casework';
import {
  getRefundRecoveryChecksUseCase,
  getRefundRecoveryUseCase,
  type RefundRecovery,
  type RefundRecoveryChecks,
} from '../../../../../domain/payment';

type Shown = Pick<
  RefundRecovery,
  'amountMinor' | 'status' | 'cause' | 'failureReason' | 'requestedAt' | 'failedAt'
>;

/** Reembolso recusado, para quem está com o caso (D56): sem IDs do Stripe, com a chave só coberta. */
export interface RefundRecoveryDeskView extends Shown {
  pixKey: { kind: string; masked: string; receivedAt: string } | null;
  approval: RefundRecovery['approval'];
  payment: RefundRecovery['payment'];
  /** Conferido agora no Stripe; `null` quando não há o que decidir ou o Stripe não respondeu. */
  checks: RefundRecoveryChecks | null;
}

/** Passos em que alguém decide sobre o dinheiro: só neles vale perguntar ao Stripe. */
const DECIDING: readonly RefundRecovery['status'][] = [
  'retry',
  'awaiting_key',
  'key_received',
  'approval_pending',
  'approved',
];

export async function toRefundRecoveryDeskView(
  supportCase: SupportCase,
  mine: boolean
): Promise<RefundRecoveryDeskView | null> {
  if (supportCase.linked?.type !== 'refund_recovery') return null;
  const recovery = await getRefundRecoveryUseCase(supportCase.linked.id);
  if (!recovery) return null;
  const { pixKey } = recovery;
  return {
    amountMinor: recovery.amountMinor,
    status: recovery.status,
    cause: recovery.cause,
    failureReason: recovery.failureReason,
    requestedAt: recovery.requestedAt,
    failedAt: recovery.failedAt,
    pixKey: pixKey && {
      kind: pixKey.kind,
      masked: pixKey.masked,
      receivedAt: pixKey.receivedAt,
    },
    approval: recovery.approval,
    payment: recovery.payment,
    checks:
      mine && DECIDING.includes(recovery.status)
        ? // Sem resposta do Stripe a tela avisa; a decisão confere de novo no servidor.
          await getRefundRecoveryChecksUseCase(recovery).catch(() => null)
        : null,
  };
}
