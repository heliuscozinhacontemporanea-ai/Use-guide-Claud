import {
  type CaseContactChannel,
  type CaseTopic,
  openCaseByTeamUseCase,
  type SupportCase,
} from '../../../../domain/casework';
import type { StaffActor } from '../../../../domain/staff';
import { getUserProfileUseCase } from '../../../../domain/users';
import { relatedUidsOf } from '../openSupportCaseApplicationUseCase';
import { loadSupportPurchase, type SupportPurchaseRef } from '../supportPurchase';
import { caseAgentOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

/**
 * Quem comprou falou por WhatsApp, e-mail ou telefone: o contato vira atendimento da compra, já com
 * quem registrou, e a resposta sai no app. É também o que dá motivo para abrir a ficha.
 */
export async function recordContactApplicationUseCase(
  actor: StaffActor,
  ref: SupportPurchaseRef,
  input: { topic: CaseTopic; channel: CaseContactChannel; note: string }
): Promise<SupportCase> {
  const purchase = await loadSupportPurchase(ref);
  const buyer = await getUserProfileUseCase(purchase.buyerUid);
  const supportCase = await openCaseByTeamUseCase(caseAgentOf(actor), {
    topic: input.topic,
    channel: input.channel,
    note: input.note,
    subject: purchase.subject,
    requesterUid: purchase.buyerUid,
    relatedUids: relatedUidsOf(purchase, null),
    locale: buyer?.preferredLocale ?? 'pt-BR',
  });
  await recordCaseAudit(actor, 'case.contact', supportCase, { reason: input.channel });
  return supportCase;
}
