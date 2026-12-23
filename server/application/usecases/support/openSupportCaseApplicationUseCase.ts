import {
  type CaseCause,
  type CaseQueue,
  openCaseIncidentUseCase,
  openSupportCaseUseCase,
  type SupportCase,
} from '../../../domain/casework';
import { getUserProfileUseCase } from '../../../domain/users';
import type { Locale } from '../../../shared/kernel/locale';
import {
  type DiagnosisRequest,
  diagnoseSupportCaseApplicationUseCase,
} from './diagnoseSupportCaseApplicationUseCase';
import type { SupportPurchase } from './supportPurchase';

export interface OpenSupportCaseRequest extends DiagnosisRequest {
  message: string;
}

/** Abre o atendimento com a causa já anexada; falha nossa abre também o incidente (D54, decisão 5). */
export async function openSupportCaseApplicationUseCase(
  uid: string,
  request: OpenSupportCaseRequest,
  deviceLocale: Locale
): Promise<SupportCase> {
  const [{ purchase, cause }, profile] = await Promise.all([
    diagnoseSupportCaseApplicationUseCase(uid, request),
    getUserProfileUseCase(uid),
  ]);
  const { supportCase, created } = await openSupportCaseUseCase({
    topic: request.topic,
    subject: purchase.subject,
    requesterUid: uid,
    relatedUids: relatedUidsOf(purchase, cause),
    locale: profile?.preferredLocale ?? deviceLocale,
    queue: queueOf(cause),
    cause,
    message: request.message,
  });
  if (created && cause?.code === 'data_mismatch') {
    await openCaseIncidentUseCase(supportCase, { staffUid: null, note: '' });
  }
  return supportCase;
}

/** Pagamento ainda sem confirmação já nasce no Atendimento 2 (caso C2); o resto, no 1. */
export function queueOf(cause: CaseCause | null): CaseQueue {
  return cause?.code === 'payment_confirming' ? 'support2' : 'support1';
}

/**
 * Contas ligadas à compra: quem comprou, quem vendeu e quem está com o ingresso de que se fala. É o que
 * impede a equipe de cuidar de caso próprio (§7.11) e o que a exclusão de conta percorre (§7.5).
 */
export function relatedUidsOf(purchase: SupportPurchase, cause: CaseCause | null): string[] {
  const holder =
    purchase.type === 'ticket_order'
      ? purchase.tickets.find((ticket) => ticket.position === cause?.facts.position)?.ownerUserId
      : undefined;
  return [purchase.buyerUid, purchase.sellerUid, holder].filter((uid): uid is string => !!uid);
}
