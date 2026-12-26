import { getDeskCaseUseCase } from '../../../../../domain/casework';
import {
  type PixKeyKind,
  type RefundRecovery,
  revealRefundPixKeyUseCase,
} from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { getUserProfileUseCase } from '../../../../../domain/users';
import { requireCaseAudit } from '../caseAudit';
import { assertMoneyStepUp } from '../moneyStep';
import { heldRefundRecovery } from './heldRefundRecovery';
import { sellerNameOf } from './sellerNameOf';

/** AGENTS.md §7.6: a chave inteira aparece por 5 minutos, e cada leitura fica na Auditoria. */
const VISIBLE_SECONDS = 300;

export interface RevealedPixKey {
  kind: PixKeyKind;
  value: string;
  /** Nome que o banco precisa mostrar: se for outro, não se paga. */
  holderName: string;
  /** Duração, e não hora: o relógio do aparelho pode estar errado. */
  visibleForSeconds: number;
}

export async function revealRefundPixKeyApplicationUseCase(
  actor: StaffActor,
  caseId: string
): Promise<RevealedPixKey> {
  assertMoneyStepUp(actor);
  const { agent, recovery } = await heldRefundRecovery(actor, caseId);
  const [{ supportCase }, holderName] = await Promise.all([
    getDeskCaseUseCase(agent, caseId),
    holderNameOf(recovery),
  ]);
  // O registro vem antes da chave: sem Auditoria, ninguém vê.
  await requireCaseAudit(actor, 'case.pix.reveal', supportCase, {
    reason: recovery.cause,
    flags: ['stepUp'],
  });
  const key = await revealRefundPixKeyUseCase(recovery.id);
  return {
    ...key,
    holderName,
    visibleForSeconds: VISIBLE_SECONDS,
  };
}

/** Quem comprou ou, na parte do parceiro, a razão social do CNPJ que vendeu: é dela que o dinheiro é. */
async function holderNameOf(recovery: RefundRecovery): Promise<string> {
  if (recovery.source.kind === 'partner_share') return (await sellerNameOf(recovery)) ?? '';
  const profile = recovery.recipientUid ? await getUserProfileUseCase(recovery.recipientUid) : null;
  return [profile?.firstName, profile?.lastName].filter(Boolean).join(' ');
}
