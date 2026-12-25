import { getDeskCaseUseCase } from '../../../../../domain/casework';
import { type PixKeyKind, revealRefundPixKeyUseCase } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { getUserProfileUseCase } from '../../../../../domain/users';
import { requireCaseAudit } from '../caseAudit';
import { assertMoneyStepUp } from '../moneyStep';
import { heldRefundRecovery } from './heldRefundRecovery';

/** AGENTS.md §7.6: a chave inteira aparece por 5 minutos, e cada leitura fica na Auditoria. */
const VISIBLE_SECONDS = 300;

export interface RevealedPixKey {
  kind: PixKeyKind;
  value: string;
  /** Nome que o banco precisa mostrar: se for outro, não se paga. */
  buyerName: string;
  /** Duração, e não hora: o relógio do aparelho pode estar errado. */
  visibleForSeconds: number;
}

export async function revealRefundPixKeyApplicationUseCase(
  actor: StaffActor,
  caseId: string
): Promise<RevealedPixKey> {
  assertMoneyStepUp(actor);
  const { agent, recovery } = await heldRefundRecovery(actor, caseId);
  const [{ supportCase }, profile] = await Promise.all([
    getDeskCaseUseCase(agent, caseId),
    recovery.buyerUid ? getUserProfileUseCase(recovery.buyerUid) : null,
  ]);
  // O registro vem antes da chave: sem Auditoria, ninguém vê.
  await requireCaseAudit(actor, 'case.pix.reveal', supportCase, {
    reason: recovery.cause,
    flags: ['stepUp'],
  });
  const key = await revealRefundPixKeyUseCase(recovery.id);
  return {
    ...key,
    buyerName: [profile?.firstName, profile?.lastName].filter(Boolean).join(' '),
    visibleForSeconds: VISIBLE_SECONDS,
  };
}
