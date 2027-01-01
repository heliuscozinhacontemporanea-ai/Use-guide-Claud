import {
  type AuditArea,
  type AuditFlag,
  type AuditRetention,
  recordAuditEntryUseCase,
} from '../../../domain/audit';
import {
  type GroupHandedOver,
  STAFF_SYSTEM_UID,
  type StaffMember,
  USE_GUIDE_ORG_ID,
} from '../../../domain/staff';
import { currentRequestOrigin } from '../../../infrastructure/http/requestOrigin';
import { currentLogContext } from '../../../infrastructure/logging/structuredLog';

export interface ConsoleAuditInput {
  /** `system`: ação automática do console, como o fim da revisão (D45). */
  actor: StaffMember | typeof STAFF_SYSTEM_UID;
  /** Código estável, ex.: `staff.grant.approve`. */
  action: string;
  /**
   * Equipe e acesso pelo id; atendimento e compra pelo número mostrado às pessoas (§9.6), que é como a
   * Auditoria os escreve.
   */
  target: {
    type:
      | 'staffMember'
      | 'staffInvite'
      | 'staffGroup'
      | 'staffGrant'
      | 'case'
      | 'purchase'
      | 'search';
    id: string;
  };
  /** Sem área, é Acesso. */
  area?: AuditArea;
  /** Leitura de ficha fica 1 ano; sem isto, a entrada é de decisão e fica 5 (§7.5). */
  retention?: AuditRetention;
  reason?: string;
  note?: string;
  flags?: AuditFlag[];
}

/**
 * Registro da ação na Auditoria, depois da ação. Se a gravação falhar, a ação continua valendo e o erro vai
 * para o Error Reporting.
 */
export async function recordConsoleAudit(input: ConsoleAuditInput): Promise<void> {
  try {
    await requireConsoleAudit(input);
  } catch (error) {
    console.error(
      { domain: 'console', operation: 'audit.record' },
      `Auditoria não gravada: ${input.action}`,
      error instanceof Error ? error.name : 'unknown'
    );
  }
}

/**
 * Registro que vem antes e impede a ação se falhar (§7.6): dado pessoal só abre com a leitura gravada. Leva
 * o de onde da requisição (IP, sessão e aparelho).
 */
export async function requireConsoleAudit(input: ConsoleAuditInput): Promise<void> {
  const actor =
    input.actor === STAFF_SYSTEM_UID
      ? { uid: STAFF_SYSTEM_UID, isOwner: false, roleIds: [], orgId: USE_GUIDE_ORG_ID }
      : {
          uid: input.actor.uid,
          isOwner: input.actor.isOwner,
          roleIds: [...new Set(input.actor.grants.map((grant) => grant.roleId))],
          orgId: input.actor.orgId,
        };
  const requestId = currentLogContext()?.requestId;
  const origin = currentRequestOrigin();
  await recordAuditEntryUseCase({
    actor,
    action: input.action,
    area: input.area ?? 'access',
    target: input.target,
    ...(input.reason ? { reason: input.reason } : {}),
    ...(input.note ? { note: input.note } : {}),
    ...(input.flags?.length ? { flags: input.flags } : {}),
    ...(requestId ? { requestId } : {}),
    ...(origin ? { origin } : {}),
    retention: input.retention ?? 'decision',
  });
}

/**
 * Alvo da troca de dono: `grupo:uid`, para a Auditoria dizer quem passou a cuidar mesmo depois de outra
 * troca (D46 regra 4), como o treinamento guarda `uid:papel`.
 */
export function groupOwnerTarget(groupId: string, ownerUid: string) {
  return { type: 'staffGroup' as const, id: `${groupId}:${ownerUid}` };
}

/**
 * Uma entrada "Trocou o dono do grupo" por grupo passado junto do desligamento ou do fim do papel, com o
 * motivo da decisão e a marca da tela (D46 regra 4). Gravadas antes da entrada da decisão.
 */
export async function recordGroupHandover(input: {
  actor: StaffMember;
  handedOver: readonly GroupHandedOver[];
  reason: string;
  flag: AuditFlag;
}): Promise<void> {
  for (const change of input.handedOver) {
    await recordConsoleAudit({
      actor: input.actor,
      action: 'staff.group.owner',
      target: groupOwnerTarget(change.groupId, change.ownerUid),
      reason: input.reason,
      flags: [input.flag],
    });
  }
}
